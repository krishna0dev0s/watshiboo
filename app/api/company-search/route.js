import { guardApi, LIMITS, clampText } from "@/lib/api-guard";
import { asData, DATA_RULE, generateJSON, publicAIErrorMessage } from "@/lib/ai";
import { CompanyJobsSchema } from "@/lib/ai-schemas";

export async function POST(req) {
  const guard = await guardApi("company-search", LIMITS.ai);
  if (guard.response) return guard.response;

  const body = await req.json().catch(() => null);
  const companyName = clampText(body?.companyName, 100);
  if (!companyName) {
    return Response.json({ error: "Company name is required" }, { status: 400 });
  }

  try {
    const { jobPosts } = await generateJSON(
      `Generate 3-5 realistic, typical job openings at this company, based on what you
know about it (its products, tech stack and usual roles):

${asData("company", companyName)}`,
      CompanyJobsSchema,
      { system: `You are a recruitment expert. ${DATA_RULE}` }
    );

    return Response.json({ company: { name: companyName, jobPosts } });
  } catch (error) {
    return Response.json(
      { error: publicAIErrorMessage(error, "Failed to search company") },
      { status: 502 }
    );
  }
}
