'use server';

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { assertWithinLimit, clampText } from "@/lib/api-guard";
import { asData, DATA_RULE, generateText } from "@/lib/ai";
import { runAction, UserFacingError } from "@/lib/action-result";
import { industryLabel } from "@/lib/industry";

async function requireDbUser(options) {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");
    const user = await db.user.findUnique({ where: { clerkUserId: userId }, ...options });
    if (!user) throw new Error("User not found");
    return { userId, user };
}

export async function saveResume(content) {
    return runAction(async () => {
        const { user } = await requireDbUser();
        if (typeof content !== "string" || content.length > 50_000) {
            throw new UserFacingError("Resume is too long");
        }

        const resume = await db.resume.upsert({
            where: { userId: user.id },
            update: { content },
            create: { userId: user.id, content },
        });
        revalidatePath("/resume");
        return resume;
    }, "Failed to save resume");
}

export async function getResume() {
    const { user } = await requireDbUser();
    return db.resume.findUnique({ where: { userId: user.id } });
}

const IMPROVE_TYPES = ["experience", "education", "project", "projects", "summary", "skills"];

export async function improveWithAI({ current, type } = {}) {
    return runAction(async () => {
        const { userId, user } = await requireDbUser({ include: { industryInsights: true } });

        const text = clampText(current, 3_000);
        if (!text) throw new UserFacingError("Write a description first, then improve it");
        const section = IMPROVE_TYPES.includes(String(type).toLowerCase())
            ? String(type).toLowerCase()
            : "experience";

        assertWithinLimit("improve-with-ai", userId);

        const insights = user.industryInsights;
        return await generateText(
            `Improve this ${section} description from a resume for a professional in
${industryLabel(user.industry)}.

Industry context: demand ${insights?.demandLevel ?? "unknown"}, outlook ${insights?.marketOutlook ?? "unknown"},
in-demand skills: ${(insights?.topSkills ?? []).join(", ") || "unknown"}.

Requirements:
- Strong action verbs; focus on impact and results rather than duties.
- Keep every fact true. Don't invent numbers; where a metric would help but isn't
  given, use a placeholder like [X%].
- Use relevant industry keywords naturally.
- 3-5 lines. Return only the improved text, no preamble.

${asData("current_description", text)}`,
            { system: `You are an expert resume writer. ${DATA_RULE}`, maxOutputTokens: 600 }
        );
    }, "Failed to improve content");
}
