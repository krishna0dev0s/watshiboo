"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { generateAIInsights } from "@/lib/insights-ai";
import { INSIGHTS_TTL_MS } from "@/lib/insights";
import { assertWithinLimit } from "@/lib/api-guard";

export async function getIndustryInsights() {
  try {
    const { userId } = await auth();
    if (!userId) {
      throw new Error("Unauthorized: Please sign in to access industry insights");
    }

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        industryInsights: true,
      },
    });

    if (!user) {
      throw new Error("User not found. Please complete your profile first.");
    }

    if (!user.industry) {
      throw new Error("Industry not specified. Please update your profile.");
    }

    const now = new Date();

    // Fresh insights: return them without calling the AI.
    if (user.industryInsights && user.industryInsights.nextUpdate >= now) {
      return user.industryInsights;
    }

    // Missing or stale: regenerate (rate-limited per user, since this costs money).
    assertWithinLimit("dashboard-insights", userId);
    const insights = await generateAIInsights(user.industry);
    const data = {
      ...insights,
      lastUpdated: now,
      nextUpdate: new Date(now.getTime() + INSIGHTS_TTL_MS),
    };

    // upsert so two users in the same industry can't race into a unique-key error.
    return await db.industryInsight.upsert({
      where: { industry: user.industry },
      update: data,
      create: { industry: user.industry, ...data },
    });
  } catch (error) {
    console.error("Error in getIndustryInsights:", error?.message);
    throw new Error("Failed to get industry insights. Please try again later.");
  }
}
