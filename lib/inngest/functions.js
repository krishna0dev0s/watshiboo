import { db } from "@/lib/prisma";
import { inngest } from "./client";
import { buildInsightsPrompt } from "@/lib/insights-ai";
import { generateJSON } from "@/lib/ai";
import { IndustryInsightsSchema } from "@/lib/ai-schemas";
import { INSIGHTS_TTL_MS } from "@/lib/insights";

export const generateIndustryInsights = inngest.createFunction(
  {
    id: "generate-industry-insights",
    name: "Generate Industry Insights",
    // Weekly, Sunday 00:00 UTC. (It used to run every hour.)
    triggers: [{ cron: "0 0 * * 0" }],
  },
  async ({ step }) => {
    // Only refresh industries that are due and that someone actually uses.
    const industries = await step.run("Fetch industries due for refresh", () =>
      db.industryInsight.findMany({
        where: { nextUpdate: { lte: new Date() }, users: { some: {} } },
        select: { industry: true },
      })
    );

    const results = { updated: 0, failed: [] };

    for (const { industry } of industries) {
      // One bad industry must not stop the rest of the run.
      try {
        const insights = await step.ai.wrap(
          `gemini-${industry}`,
          (prompt) => generateJSON(prompt, IndustryInsightsSchema),
          buildInsightsPrompt(industry)
        );

        await step.run(`Update ${industry} insights`, () =>
          db.industryInsight.update({
            where: { industry },
            data: {
              ...insights,
              lastUpdated: new Date(),
              nextUpdate: new Date(Date.now() + INSIGHTS_TTL_MS),
            },
          })
        );
        results.updated += 1;
      } catch (error) {
        console.error(`Failed to refresh insights for ${industry}:`, error?.message);
        results.failed.push(industry);
      }
    }

    return results;
  }
);
