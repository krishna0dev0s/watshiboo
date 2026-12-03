"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { signQuiz, verifyQuiz } from "@/lib/quiz-token";
import { assertWithinLimit, clampText } from "@/lib/api-guard";
import { asData, DATA_RULE, generateJSON, generateText, publicAIErrorMessage } from "@/lib/ai";
import { AnswerFeedbackSchema, QuizSchema } from "@/lib/ai-schemas";
import { industryLabel } from "@/lib/industry";
import { runAction, UserFacingError } from "@/lib/action-result";

async function requireDbUser() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({ where: { clerkUserId: userId } });
  if (!user) throw new Error("User not found. Please complete your profile first.");
  return { userId, user };
}

// ---------------------------------------------------------------------------
// Industry multiple-choice quiz
// ---------------------------------------------------------------------------

export async function generateQuiz() {
  return runAction(() => generateQuizImpl(), "Failed to generate quiz questions");
}

async function generateQuizImpl() {
  const { userId, user } = await requireDbUser();
  assertWithinLimit("generate-quiz", userId);

  try {
    const { questions } = await generateJSON(
      `Generate 10 multiple-choice technical interview questions for a professional in
${industryLabel(user.industry)}${user.skills?.length ? ` with expertise in ${user.skills.join(", ")}` : ""}.
Mix difficulty levels. Each question has exactly 4 distinct options, correctAnswer must
be copied exactly from the options, and the explanation says why it's right.`,
      QuizSchema,
      { system: "You write accurate, unambiguous technical interview questions." }
    );

    const valid = questions.filter((q) => q.options.includes(q.correctAnswer));
    if (valid.length < 5) throw new Error("Not enough valid questions");

    // The token lets saveQuizResult trust these questions and grade them itself.
    return { questions: valid, token: signQuiz(userId, valid) };
  } catch (error) {
    console.error("Error generating quiz:", error?.message);
    throw new UserFacingError(publicAIErrorMessage(error, "Failed to generate quiz questions"));
  }
}

export async function saveQuizResult(quizToken, answers) {
  return runAction(() => saveQuizResultImpl(quizToken, answers), "Failed to save quiz result");
}

async function saveQuizResultImpl(quizToken, answers) {
  const { userId, user } = await requireDbUser();

  // Questions come from the signed token and the score is computed here, so a
  // client can't submit made-up questions or a made-up score.
  const { questions } = verifyQuiz(userId, quizToken);
  const safeAnswers = Array.isArray(answers) ? answers : [];

  const questionResults = questions.map((q, index) => {
    const userAnswer = typeof safeAnswers[index] === "string" ? safeAnswers[index] : null;
    return {
      question: q.question,
      answer: q.correctAnswer,
      userAnswer,
      isCorrect: q.correctAnswer === userAnswer,
      explanation: q.explanation,
    };
  });

  const score =
    (questionResults.filter((q) => q.isCorrect).length / questionResults.length) * 100;

  const wrongAnswers = questionResults.filter((q) => !q.isCorrect);
  let improvementTip = null;
  if (wrongAnswers.length > 0) {
    try {
      improvementTip = await generateText(
        `A ${industryLabel(user.industry)} professional got these interview questions wrong:

${wrongAnswers
  .map((q) => `Question: ${q.question}\nCorrect answer: ${q.answer}\nTheir answer: ${q.userAnswer ?? "(none)"}`)
  .join("\n\n")}

In at most 2 encouraging sentences, say what to learn or practice next. Focus on the
knowledge gaps, don't list the mistakes.`,
        { maxOutputTokens: 300 }
      );
    } catch (error) {
      // The tip is a nice-to-have; save the result without it.
      console.error("Error generating improvement tip:", error?.message);
    }
  }

  try {
    const assessment = await db.assessment.create({
      data: {
        userId: user.id,
        quizScore: score,
        questions: questionResults,
        category: "Technical",
        improvementTip,
      },
    });
    revalidatePath("/interview");
    return assessment;
  } catch (error) {
    console.error("Error saving quiz result:", error?.message);
    throw new Error("Failed to save quiz result");
  }
}

export async function getAssessments() {
  const { user } = await requireDbUser();

  return db.assessment.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });
}

// ---------------------------------------------------------------------------
// Company interview: written answers graded by AI
// ---------------------------------------------------------------------------

/**
 * `interviewToken` comes from /api/interview-questions and pins the exact
 * questions (plus company and role). Each written answer is graded 0-10 by the
 * AI with strengths and improvements; the overall score is the average.
 */
export async function saveInterviewAssessment(interviewToken, answers) {
  return runAction(
    () => saveInterviewAssessmentImpl(interviewToken, answers),
    "Failed to save your interview. Please try again."
  );
}

async function saveInterviewAssessmentImpl(interviewToken, answers) {
  const { userId, user } = await requireDbUser();
  const { questions, meta } = verifyQuiz(userId, interviewToken);

  const safeAnswers =
    answers && typeof answers === "object" ? answers : {};
  const answerFor = (idx) => clampText(safeAnswers[idx] ?? safeAnswers[String(idx)], 8_000);

  assertWithinLimit("grade-interview", userId);

  let feedback;
  try {
    feedback = await generateJSON(
      `Grade this ${meta.jobTitle ? `${meta.jobTitle} ` : ""}interview${meta.companyName ? ` at ${meta.companyName}` : ""}.
For every question (0-based index), give a score from 0 to 10, a verdict, up to 3
specific strengths and up to 3 specific improvements. Unanswered questions score 0 with
verdict "unanswered". For coding answers, judge correctness, edge cases and complexity.
Be fair and specific; reference what the candidate actually wrote. Then give 2-3
sentences of overall feedback.

${questions
  .map(
    (q, idx) => `Question ${idx} (${q.type}, ${q.difficulty}): ${q.question}
Reference answer: ${q.sampleAnswer}
${asData("candidate_answer", answerFor(idx) || "(no answer)")}`
  )
  .join("\n\n")}`,
      AnswerFeedbackSchema,
      { system: `You are a senior interviewer giving constructive, honest feedback. ${DATA_RULE}` }
    );
  } catch (error) {
    console.error("Interview grading failed:", error?.message);
    throw new UserFacingError(
      publicAIErrorMessage(error, "Failed to grade your interview. Please try again.")
    );
  }

  const byIndex = new Map(feedback.results.map((r) => [r.index, r]));

  const questionResults = questions.map((q, idx) => {
    const userAnswer = answerFor(idx);
    const result = byIndex.get(idx);
    const score = userAnswer ? Math.min(10, Math.max(0, result?.score ?? 0)) : 0;
    return {
      question: q.question,
      answer: q.sampleAnswer,
      userAnswer,
      isCorrect: score >= 6,
      score,
      verdict: userAnswer ? result?.verdict ?? "needs-work" : "unanswered",
      strengths: result?.strengths ?? [],
      improvements: result?.improvements ?? [],
      type: q.type,
      difficulty: q.difficulty,
    };
  });

  const quizScore =
    (questionResults.reduce((sum, q) => sum + q.score, 0) / (questionResults.length * 10)) * 100;

  const assessment = await db.assessment.create({
    data: {
      userId: user.id,
      quizScore,
      questions: questionResults,
      category: `Interview - ${clampText(meta.companyName, 100)} (${clampText(meta.jobTitle, 120)})`,
      improvementTip: feedback.overallFeedback,
    },
  });

  revalidatePath("/interview");
  return assessment;
}
