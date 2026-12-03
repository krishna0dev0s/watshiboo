"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { assertWithinLimit, clampText, MAX_RESUME_CHARS } from "@/lib/api-guard";
import { asData, DATA_RULE, generateJSON } from "@/lib/ai";
import { JobMatchSchema, SkillRoadmapSchema } from "@/lib/ai-schemas";
import { runAction, UserFacingError } from "@/lib/action-result";
import { industryLabel } from "@/lib/industry";

async function requireDbUser(options) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const user = await db.user.findUnique({ where: { clerkUserId: userId }, ...options });
  if (!user) throw new UserFacingError("Please complete your profile first.");
  return { userId, user };
}

// ---------------------------------------------------------------------------
// Resume ↔ job description match
// ---------------------------------------------------------------------------

/**
 * Compares a resume with a job description: match score, matched and missing
 * keywords, bullet-point rewrites and gaps. Uses the saved resume unless
 * `resumeText` is given.
 */
export async function matchResumeToJob({ jobDescription, resumeText } = {}) {
  return runAction(async () => {
    const { userId, user } = await requireDbUser({ include: { resumes: true } });

    const job = clampText(jobDescription, 10_000);
    if (job.length < 50) {
      throw new UserFacingError("Paste the full job description (at least a few sentences).");
    }

    const resume = clampText(resumeText, MAX_RESUME_CHARS) || user.resumes?.content || "";
    if (resume.trim().length < 100) {
      throw new UserFacingError(
        "Save a resume in the Resume Builder first, or paste your resume text."
      );
    }

    assertWithinLimit("job-match", userId);

    return generateJSON(
      `Compare the resume with the job description the way an ATS and a recruiter would.

- matchScore: 0-100 fit, weighting must-have requirements most.
- matchedKeywords: skills/tools/qualifications from the job that the resume shows.
- missingKeywords: important ones it lacks, with importance and a truthful suggestion of
  where they could be added IF the candidate has that experience.
- bulletRewrites: up to 5 existing resume bullets rewritten to align with the job,
  using only facts already in the resume (use [X%]-style placeholders for unknown numbers).
- gaps: requirements the resume doesn't evidence at all.

${asData("job_description", job)}

${asData("resume", resume)}`,
      JobMatchSchema,
      { system: `You are an expert technical recruiter and ATS specialist. ${DATA_RULE}` }
    );
  }, "Failed to compare your resume with the job. Please try again.");
}

// ---------------------------------------------------------------------------
// Personalized skill roadmap
// ---------------------------------------------------------------------------

export async function getRoadmap() {
  const { userId } = await auth();
  if (!userId) return null;
  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    select: { roadmap: true },
  });
  return user?.roadmap?.content ? { ...user.roadmap.content, updatedAt: user.roadmap.updatedAt } : null;
}

export async function generateRoadmap({ targetRole, weeks } = {}) {
  return runAction(async () => {
    const { userId, user } = await requireDbUser({ include: { industryInsights: true } });
    if (!user.industry) throw new UserFacingError("Please complete your profile first.");

    const role = clampText(targetRole, 120);
    const numWeeks = [4, 6, 8].includes(Number(weeks)) ? Number(weeks) : 6;
    const insights = user.industryInsights;

    assertWithinLimit("roadmap", userId);

    const roadmap = await generateJSON(
      `Create a ${numWeeks}-week learning roadmap for this person.

Industry: ${industryLabel(user.industry)}
Years of experience: ${user.experience ?? "unknown"}
Current skills: ${user.skills?.join(", ") || "not listed"}
${asData("bio", user.bio || "")}
${role ? asData("target_role", role) : "Target role: pick the most natural next step for them."}
In-demand skills in their industry: ${(insights?.topSkills ?? []).join(", ") || "unknown"}
Recommended skills: ${(insights?.recommendedSkills ?? []).join(", ") || "unknown"}

- skillGaps: the 3-6 most valuable skills they're missing, prioritized, with why.
- weeks: exactly ${numWeeks} weeks, each with a focus, 2-5 concrete tasks (build/practice,
  not just "read"), up to 3 well-known FREE resources by name (no URLs), and a milestone.
- Be realistic for someone studying ~6-8 hours a week alongside work.`,
      SkillRoadmapSchema,
      { system: `You are a pragmatic senior career mentor. ${DATA_RULE}` }
    );

    await db.skillRoadmap.upsert({
      where: { userId: user.id },
      update: { content: roadmap },
      create: { userId: user.id, content: roadmap },
    });

    revalidatePath("/dashboard");
    return { ...roadmap, updatedAt: new Date() };
  }, "Failed to create your roadmap. Please try again.");
}
