import { guardApi, LIMITS } from "@/lib/api-guard";
import { asData, DATA_RULE, generateText, publicAIErrorMessage } from "@/lib/ai";
import { ResumeExtractSchema } from "@/lib/ai-schemas";

export async function POST(req) {
  const guard = await guardApi("generate-resume", LIMITS.aiHeavy);
  if (guard.response) return guard.response;

  const raw = await req.text();
  if (raw.length > 100_000) {
    return Response.json({ error: "Resume data is too large" }, { status: 413 });
  }

  // Validate the shape so arbitrary JSON can't be smuggled into the prompt.
  let resumeData;
  try {
    resumeData = ResumeExtractSchema.parse(JSON.parse(raw)?.resumeData);
  } catch {
    return Response.json({ error: "No valid resume data provided" }, { status: 400 });
  }

  try {
    const resume = await generateText(
      `Create a polished, ATS-friendly resume in Markdown using ONLY the data below.

Structure:
1. Header: full name, then email | phone | location | LinkedIn (only those provided).
2. Professional summary: 2-3 sentences, specific to this person.
3. Skills: grouped into sensible categories as bullet lists.
4. Experience: for each role, bold job title, company, dates, then 3-5 bullets that
   start with strong action verbs and focus on impact.
5. Education: degree, school, graduation date.
6. Certifications.

Rules: never invent achievements, numbers, skills or employers. Omit sections with no
data. Return only the resume, starting with the name.

${asData("resume_data", JSON.stringify(resumeData, null, 2))}`,
      { system: `You are an elite professional resume writer. ${DATA_RULE}` }
    );

    return Response.json({ resume });
  } catch (error) {
    return Response.json(
      { error: publicAIErrorMessage(error, "Failed to generate resume") },
      { status: 502 }
    );
  }
}
