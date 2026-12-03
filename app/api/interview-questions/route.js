import { guardApi, LIMITS, clampText } from "@/lib/api-guard";
import { asData, DATA_RULE, generateJSON, publicAIErrorMessage } from "@/lib/ai";
import { InterviewQuestionsSchema } from "@/lib/ai-schemas";
import { signQuiz } from "@/lib/quiz-token";

const LEVELS = ["Junior", "Mid", "Senior"];

export async function POST(req) {
  const guard = await guardApi("interview-questions", LIMITS.ai);
  if (guard.response) return guard.response;

  const body = await req.json().catch(() => null);
  const companyName = clampText(body?.companyName, 100);
  const jobTitle = clampText(body?.jobTitle, 120);
  const jobDescription = clampText(body?.jobDescription, 4000);
  const skills = Array.isArray(body?.skills)
    ? body.skills.slice(0, 30).map((s) => clampText(s, 60)).filter(Boolean)
    : [];
  const level = LEVELS.includes(body?.level) ? body.level : "Mid";

  if (!companyName || !jobTitle) {
    return Response.json(
      { error: "Company name and job title are required" },
      { status: 400 }
    );
  }

  try {
    const { questions } = await generateJSON(
      `Generate 10 interview questions for a ${level}-level role:
- 3 behavioral questions about the company's culture and values
- 3 technical questions for the role and its skills
- 3 coding questions if the role involves coding, otherwise more technical questions
- 1 situational / problem-solving question
Make them specific to the company where possible. Include 1-3 hints and a strong sample
answer for each. For coding questions include a starter code template and expected
output; otherwise leave those empty.

${asData("company", companyName)}
${asData("job_title", jobTitle)}
${jobDescription ? asData("job_description", jobDescription) : ""}
${skills.length ? asData("skills", skills.join(", ")) : ""}`,
      InterviewQuestionsSchema,
      { system: `You are an expert interview coach. ${DATA_RULE}` }
    );

    // Signed so the answers can be graded against exactly these questions later.
    const token = signQuiz(guard.userId, questions, { companyName, jobTitle });
    return Response.json({ company: companyName, jobTitle, questions, token });
  } catch (error) {
    return Response.json(
      { error: publicAIErrorMessage(error, "Failed to generate interview questions") },
      { status: 502 }
    );
  }
}
