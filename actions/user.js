"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { generateAIInsights } from "@/lib/insights-ai";
import { INSIGHTS_TTL_MS } from "@/lib/insights";
import { isValidIndustry } from "@/lib/industry";
import { assertWithinLimit, clampText } from "@/lib/api-guard";
import { runAction, UserFacingError } from "@/lib/action-result";

function parseProfileInput(data) {
  if (!data || typeof data !== "object") throw new UserFacingError("Invalid profile data");

  // Only industries from data/industries.js are allowed. Previously any string
  // was accepted and created a new AI-generated IndustryInsight row.
  if (!isValidIndustry(data.industry)) {
    throw new UserFacingError("Please select a valid industry and specialization");
  }

  const experience = Number.parseInt(data.experience, 10);
  if (!Number.isInteger(experience) || experience < 0 || experience > 50) {
    throw new UserFacingError("Experience must be between 0 and 50 years");
  }

  const bio = clampText(data.bio, 500);
  if (!bio) throw new UserFacingError("Bio is required");

  const rawSkills = Array.isArray(data.skills) ? data.skills : [data.skills];
  const skills = rawSkills
    .map((skill) => clampText(skill, 50))
    .filter(Boolean)
    .slice(0, 30);
  if (skills.length === 0) throw new UserFacingError("Skills are required");

  return { industry: data.industry, experience, bio, skills };
}

export async function updateUser(data) {
  return runAction(() => updateUserImpl(data), "Failed to update profile. Please try again.");
}

async function updateUserImpl(data) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  const userData = parseProfileInput(data);

  {
    // Generate insights BEFORE opening a transaction: the AI call (with
    // retries) can take longer than the transaction timeout.
    const existing = await db.industryInsight.findUnique({
      where: { industry: userData.industry },
      select: { id: true },
    });

    let insights = null;
    if (!existing) {
      assertWithinLimit("onboarding-insights", userId);
      insights = await generateAIInsights(userData.industry);
    }

    const updatedUser = await db.$transaction(async (tx) => {
      if (insights) {
        await tx.industryInsight.upsert({
          where: { industry: userData.industry },
          update: {},
          create: {
            industry: userData.industry,
            ...insights,
            nextUpdate: new Date(Date.now() + INSIGHTS_TTL_MS),
          },
        });
      }

      return tx.user.update({
        where: { id: user.id },
        data: userData,
      });
    });

    revalidatePath("/", "layout");
    return updatedUser;
  }
}

export async function getUserOnboardingStatus() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    select: { industry: true },
  });

  if (!user) throw new Error("User not found");

  return {
    isOnboarded: !!user.industry,
  };
}
