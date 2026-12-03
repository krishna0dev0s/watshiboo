import "server-only";
import { generateJSON } from "./ai";
import { IndustryInsightsSchema } from "./ai-schemas";
import { industryLabel } from "./industry";

// Lives outside any "use server" file on purpose: exporting it from a
// server-action module would make it a public endpoint anyone could call.

export function buildInsightsPrompt(industry) {
  const label = industryLabel(industry);
  return `Analyze the current state of the "${label}" industry in India.

Provide:
- Exactly 5 common roles with realistic annual salary ranges in Indian Rupees (INR, not
  USD): min, max and median, each with a major Indian city (Bangalore, Mumbai, Delhi NCR,
  Hyderabad, Pune, Chennai...). min <= median <= max.
- A realistic annual growth rate (percent).
- Demand level and market outlook.
- Exactly 5 top skills, 5 key trends, and 5 recommended skills to learn.`;
}

export async function generateAIInsights(industry) {
  return generateJSON(buildInsightsPrompt(industry), IndustryInsightsSchema, {
    system: "You are a professional industry analyst specialized in the Indian job market.",
  });
}
