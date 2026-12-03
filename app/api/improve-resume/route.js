import { guardApi, LIMITS, clampText, MAX_RESUME_CHARS } from "@/lib/api-guard";
import { asData, DATA_RULE, generateText, publicAIErrorMessage } from "@/lib/ai";

export async function POST(req) {
  const guard = await guardApi("improve-resume", LIMITS.aiHeavy);
  if (guard.response) return guard.response;

  const raw = await req.text();
  if (raw.length > 100_000) {
    return Response.json({ error: "Resume is too large" }, { status: 413 });
  }

  let analysis, resumeText;
  try {
    ({ analysis, resumeText } = JSON.parse(raw));
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  resumeText = clampText(resumeText, MAX_RESUME_CHARS);
  if (!analysis || !resumeText) {
    return Response.json(
      { error: "No analysis data or resume text provided" },
      { status: 400 }
    );
  }

  const improvements = (Array.isArray(analysis.improvements) ? analysis.improvements : [])
    .slice(0, 10)
    .map((imp) => `- ${clampText(imp?.area, 100)}: ${clampText(imp?.suggestion, 500)}`)
    .join("\n");

  try {
    const improvedResume = await generateText(
      `Rewrite the resume below, applying the reviewer feedback.

Keep ALL of the person's real information: contact details, employers, job titles,
dates, education, skills and certifications. Improve wording with strong action verbs,
make achievements more impactful, fix grammar, and use clean ATS-friendly Markdown with
clear sections. Never invent achievements, numbers or experience. Where a number would
help but isn't known, write a placeholder like [X%] for the person to fill in.

${asData("feedback", improvements || "General polish")}

${asData("resume", resumeText)}`,
      { system: `You are an expert resume writer. ${DATA_RULE}` }
    );

    return Response.json({ improvedResume });
  } catch (error) {
    return Response.json(
      { error: publicAIErrorMessage(error, "Failed to improve resume") },
      { status: 502 }
    );
  }
}
