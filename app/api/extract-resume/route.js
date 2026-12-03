import { guardApi, LIMITS, readPdfUpload } from "@/lib/api-guard";
import { asData, DATA_RULE, generateJSON, publicAIErrorMessage } from "@/lib/ai";
import { ResumeExtractSchema } from "@/lib/ai-schemas";

export async function POST(req) {
  const guard = await guardApi("extract-resume", LIMITS.aiHeavy);
  if (guard.response) return guard.response;

  const upload = await readPdfUpload(req);
  if (upload.response) return upload.response;

  try {
    const resumeData = await generateJSON(
      `Extract all information from this resume. Use empty strings or empty arrays for
anything that isn't present. Do not invent anything.

${asData("resume", upload.text)}`,
      ResumeExtractSchema,
      { system: `You extract structured data from resumes accurately. ${DATA_RULE}` }
    );

    return Response.json({ resumeData });
  } catch (error) {
    return Response.json(
      { error: publicAIErrorMessage(error, "Failed to extract resume") },
      { status: 502 }
    );
  }
}
