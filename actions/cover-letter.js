"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { assertWithinLimit, clampText } from "@/lib/api-guard";
import { asData, DATA_RULE, generateText } from "@/lib/ai";
import { runAction, UserFacingError } from "@/lib/action-result";
import { industryLabel } from "@/lib/industry";

async function requireDbUser() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const user = await db.user.findUnique({ where: { clerkUserId: userId } });
  if (!user) throw new Error("User not found");
  return { userId, user };
}

export async function generateCoverLetter(data) {
  return runAction(async () => {
    const { userId, user } = await requireDbUser();

    const jobTitle = clampText(data?.jobTitle, 120);
    const companyName = clampText(data?.companyName, 100);
    const jobDescription = clampText(data?.jobDescription, 8_000);
    if (!jobTitle || !companyName || !jobDescription) {
      throw new UserFacingError("Company name, job title and job description are required");
    }

    assertWithinLimit("cover-letter", userId);

    // Use the saved resume (if any) so the letter can cite real experience.
    const resume = await db.resume.findUnique({
      where: { userId: user.id },
      select: { content: true },
    });

    const content = await generateText(
      `Write a cover letter for the ${jobTitle} position at ${companyName}.

About the candidate:
- Name: ${user.name || "(not provided — sign with a placeholder)"}
- Industry: ${industryLabel(user.industry)}
- Years of experience: ${user.experience ?? "not provided"}
- Skills: ${user.skills?.join(", ") || "not provided"}
${asData("bio", user.bio || "")}
${resume?.content ? asData("resume", clampText(resume.content, 8_000)) : ""}

${asData("job_description", jobDescription)}

Requirements:
1. Professional, enthusiastic, specific tone. Max 400 words.
2. Connect the candidate's real background to the job's key requirements.
3. Only cite achievements that appear in the bio or resume; never invent employers,
   numbers or projects.
4. Proper business-letter structure, formatted in Markdown.`,
      { system: `You are an expert career writer. ${DATA_RULE}` }
    );

    const coverLetter = await db.coverLetter.create({
      data: {
        content,
        jobDescription,
        companyName,
        jobTitle,
        status: "completed",
        userId: user.id,
      },
    });

    revalidatePath("/ai-cover-letter");
    return coverLetter;
  }, "Failed to generate cover letter");
}

export async function updateCoverLetter(id, content) {
  return runAction(async () => {
    const { user } = await requireDbUser();
    if (typeof content !== "string" || !content.trim()) {
      throw new UserFacingError("Cover letter can't be empty");
    }
    if (content.length > 20_000) throw new UserFacingError("Cover letter is too long");

    // updateMany scoped to the user so nobody can edit someone else's letter.
    const { count } = await db.coverLetter.updateMany({
      where: { id: String(id), userId: user.id },
      data: { content },
    });
    if (count === 0) throw new UserFacingError("Cover letter not found");

    revalidatePath(`/ai-cover-letter/${id}`);
    revalidatePath("/ai-cover-letter");
    return { ok: true };
  }, "Failed to save cover letter");
}

export async function getCoverLetters() {
  const { user } = await requireDbUser();

  return db.coverLetter.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
}

export async function getCoverLetter(id) {
  const { user } = await requireDbUser();

  return db.coverLetter.findFirst({
    where: { id: String(id), userId: user.id },
  });
}

export async function deleteCoverLetter(id) {
  return runAction(async () => {
    const { user } = await requireDbUser();
    const { count } = await db.coverLetter.deleteMany({
      where: { id: String(id), userId: user.id },
    });
    if (count === 0) throw new UserFacingError("Cover letter not found");
    revalidatePath("/ai-cover-letter");
    return { ok: true };
  }, "Failed to delete cover letter");
}
