import { guardApi, LIMITS, clampText } from "@/lib/api-guard";
import { asData, DATA_RULE, generateJSON } from "@/lib/ai";
import { CompanySuggestionsSchema } from "@/lib/ai-schemas";

export async function POST(req) {
  const guard = await guardApi("company-suggestions", LIMITS.suggest);
  if (guard.response) return guard.response;

  const body = await req.json().catch(() => null);
  const query = clampText(body?.query, 100);
  if (!query) {
    return Response.json({ error: "Query is required", suggestions: [] }, { status: 400 });
  }

  try {
    const { suggestions } = await generateJSON(
      `Suggest 8-12 real, well-known companies whose names match or relate to this search
query, sorted by relevance. If the query is 1-2 characters, suggest popular companies
starting with it.

${asData("query", query)}`,
      CompanySuggestionsSchema,
      { system: `You suggest real company names for an autocomplete box. ${DATA_RULE}`, maxOutputTokens: 512 }
    );
    return Response.json({ suggestions });
  } catch {
    // Autocomplete is best-effort: an empty list is better than an error toast.
    return Response.json({ suggestions: [] });
  }
}
