import { guardApi, LIMITS, readPdfUpload } from "@/lib/api-guard";
import { asData, DATA_RULE, generateJSON, publicAIErrorMessage } from "@/lib/ai";
import { ResumeAnalysisSchema } from "@/lib/ai-schemas";

export async function POST(req) {
  const guard = await guardApi("analyze-resume", LIMITS.aiHeavy);
  if (guard.response) return guard.response;

  const upload = await readPdfUpload(req);
  if (upload.response) return upload.response;
  const resumeText = upload.text;

  try {
    const analysis = await generateJSON(
      `Analyze this resume comprehensively. Score each section 0-100, list up to 5 strengths,
up to 6 concrete improvements (area + specific suggestion), simple metrics, and 2-3
sentences of overall feedback. Be objective and constructive. Focus on clarity and
formatting, impact and achievements, keyword optimization, quantifiable results, and
consistency.

${asData("resume", resumeText)}`,
      ResumeAnalysisSchema,
      { system: `You are an expert resume reviewer and career coach. ${DATA_RULE}` }
    );

    return Response.json({ analysis, resumeText });
  } catch (error) {
    return Response.json(
      { error: publicAIErrorMessage(error, "Failed to analyze resume") },
      { status: 502 }
    );
  }
}
