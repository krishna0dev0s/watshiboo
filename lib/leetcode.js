import "server-only";
import { db } from "@/lib/prisma";
import { generateJSON } from "@/lib/ai";
import { LeetCodeSolutionSchema } from "@/lib/ai-schemas";

const shape = (row) => ({
  id: row.id,
  problemNumber: row.problemNumber,
  title: row.title,
  difficulty: row.difficulty,
  topics: row.topics,
  timeComplexity: row.timeComplexity,
  spaceComplexity: row.spaceComplexity,
  codeLanguage: row.language,
  ...row.solution,
});

/**
 * Returns a cached solution for (problem, language) or generates and caches
 * one. Cached answers cost nothing; only first requests hit the AI.
 */
export async function getLeetCodeSolution(problemNumber, language) {
  const cached = await db.leetCodeSolution
    .findUnique({ where: { problemNumber_language: { problemNumber, language } } })
    .catch((error) => {
      console.warn("LeetCode cache lookup failed:", error?.message);
      return null;
    });
  if (cached) return { data: shape(cached), cached: true };

  const solution = await generateJSON(
    `Explain and solve LeetCode problem #${problemNumber} in ${language}.

If you are not confident which problem #${problemNumber} is, say so clearly at the start
of "description" and solve the problem you believe it is. Provide: the title, difficulty,
topics, a short problem description, the key idea ("approach"), numbered reasoning
steps, complete runnable ${language} code (no markdown fences), time and space
complexity, and 1-2 examples. Set codeLanguage to "${language}".`,
    LeetCodeSolutionSchema,
    { system: "You are an expert competitive programmer who writes clear, correct solutions." }
  );

  const { description, approach, steps, code, examples } = solution;
  try {
    const row = await db.leetCodeSolution.upsert({
      where: { problemNumber_language: { problemNumber, language } },
      update: {},
      create: {
        problemNumber,
        language,
        title: solution.title,
        difficulty: solution.difficulty,
        topics: solution.topics,
        solution: { description, approach, steps, code, examples },
        timeComplexity: solution.timeComplexity,
        spaceComplexity: solution.spaceComplexity,
      },
    });
    return { data: shape(row), cached: false };
  } catch (error) {
    console.warn("LeetCode cache write failed:", error?.message);
    return { data: { ...solution, codeLanguage: language }, cached: false };
  }
}
