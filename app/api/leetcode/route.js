import { NextResponse } from "next/server";
import { guardApi, LIMITS } from "@/lib/api-guard";
import { getLeetCodeSolution } from "@/lib/leetcode";
import { publicAIErrorMessage } from "@/lib/ai";

const LANGUAGES = ["JavaScript", "TypeScript", "Python", "Java", "C++", "C", "C#", "Go", "Rust", "Kotlin", "Swift"];

export async function POST(req) {
  const guard = await guardApi("leetcode", LIMITS.ai);
  if (guard.response) return guard.response;

  const body = await req.json().catch(() => null);
  const problemNumber = Number(body?.problemNumber);
  const requested = typeof body?.language === "string" ? body.language.toLowerCase() : "";
  const language = LANGUAGES.find((l) => l.toLowerCase() === requested) || "JavaScript";

  if (!Number.isInteger(problemNumber) || problemNumber <= 0 || problemNumber > 10000) {
    return NextResponse.json(
      { success: false, error: "Enter a problem number between 1 and 10000" },
      { status: 400 }
    );
  }

  try {
    const { data, cached } = await getLeetCodeSolution(problemNumber, language);
    return NextResponse.json({ success: true, data, persisted: cached });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicAIErrorMessage(error, "Failed to get solution") },
      { status: 502 }
    );
  }
}
