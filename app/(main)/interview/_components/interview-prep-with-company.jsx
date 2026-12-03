"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import CodeEditor from "./code-editor";
import { saveInterviewAssessment } from "@/actions/interview";
import { unwrapActionResult } from "@/lib/action-client";

const DIFFICULTY_COLORS = {
  easy: "text-green-300",
  medium: "text-yellow-300",
  hard: "text-red-300",
};

const TYPE_ICONS = { coding: "💻", technical: "🔧", behavioral: "💬", situational: "🧭" };

const VERDICT_STYLES = {
  strong: "bg-green-500/15 text-green-300 border-green-500/30",
  acceptable: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  "needs-work": "bg-red-500/15 text-red-300 border-red-500/30",
  unanswered: "bg-muted text-muted-foreground border-border",
};

export default function InterviewPrepWithCompany({ company, job, onBack }) {
  const router = useRouter();
  const [questions, setQuestions] = useState([]);
  const [token, setToken] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/interview-questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            companyName: company,
            jobTitle: job.title,
            jobDescription: job.description,
            skills: job.skills,
            level: job.level,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Failed to fetch questions");
        if (cancelled) return;
        setQuestions(data.questions || []);
        setToken(data.token);
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load interview questions");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [company, job]);

  const finish = () => {
    router.refresh(); // reload progress / past assessments
    onBack();
  };

  if (loading) {
    return (
      <div className="w-full py-20 flex items-center justify-center">
        <Card className="border border-border shadow-md w-full max-w-md">
          <CardContent className="pt-6 flex flex-col items-center gap-4" role="status">
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
            <p className="text-lg font-medium">Generating interview questions...</p>
            <p className="text-sm text-muted-foreground">
              Customizing for {company} – {job.title}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || questions.length === 0) {
    return (
      <Card className="border border-border shadow-md">
        <CardContent className="pt-6">
          <div className="flex gap-4" role="alert">
            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-1" aria-hidden="true" />
            <div>
              <p className="font-medium">{error || "No questions found"}</p>
              <p className="text-sm text-muted-foreground mt-1">
                Please try again or select another job.
              </p>
              <Button onClick={onBack} className="mt-4 gap-2">
                <ChevronLeft className="h-4 w-4" />
                Back to Search
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (result) {
    return <InterviewResults result={result} company={company} job={job} onDone={finish} />;
  }

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const answered = Boolean(answers[currentIndex]?.trim?.());
  const answeredCount = Object.values(answers).filter((a) => a?.trim?.()).length;

  const handleAnswer = (answer) => {
    setAnswers((prev) => ({ ...prev, [currentIndex]: answer }));
  };

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      const assessment = unwrapActionResult(await saveInterviewAssessment(token, answers));
      setResult(assessment);
      toast.success("Interview graded!");
    } catch (err) {
      toast.error(err.message || "Failed to save assessment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const type = currentQuestion.type?.toLowerCase();

  return (
    <div className="w-full space-y-6">
      <Card className="border border-border bg-card/80 backdrop-blur-md shadow-md">
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-2xl">
                {company} – {job.title}
              </CardTitle>
              <CardDescription className="text-base mt-1">
                Answer in your own words. You&apos;ll get AI feedback on every answer at the end.
              </CardDescription>
            </div>
            <div className="sm:text-right">
              <p className="text-sm font-medium">
                Question {currentIndex + 1} of {questions.length}
              </p>
              <Progress
                value={((currentIndex + 1) / questions.length) * 100}
                className="h-2 w-48 mt-2"
                aria-label="Interview progress"
              />
            </div>
          </div>
        </CardHeader>
      </Card>

      <Card className="border border-border shadow-md">
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl" aria-hidden="true">
              {TYPE_ICONS[type] ?? "❓"}
            </span>
            <Badge className={DIFFICULTY_COLORS[currentQuestion.difficulty?.toLowerCase()] ?? ""}>
              {currentQuestion.difficulty || "medium"}
            </Badge>
            <Badge variant="outline">{currentQuestion.type}</Badge>
          </div>
          <CardTitle className="text-xl" id="question-text">
            {currentQuestion.question}
          </CardTitle>
          {currentQuestion.category && (
            <p className="text-sm text-muted-foreground mt-2">
              Category: {currentQuestion.category}
            </p>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {currentQuestion.hints?.length > 0 && (
            <details className="bg-background/50 border border-border rounded-lg p-4">
              <summary className="text-sm font-medium cursor-pointer">Need a hint?</summary>
              <ul className="space-y-1 mt-2">
                {currentQuestion.hints.map((hint, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-primary" aria-hidden="true">→</span>
                    {hint}
                  </li>
                ))}
              </ul>
            </details>
          )}

          {type === "coding" ? (
            <CodeEditor
              question={currentQuestion}
              value={answers[currentIndex]}
              onChange={handleAnswer}
            />
          ) : (
            <div className="bg-background/50 rounded-lg p-1 border border-border">
              <textarea
                aria-labelledby="question-text"
                value={answers[currentIndex] || ""}
                onChange={(e) => handleAnswer(e.target.value)}
                maxLength={8000}
                placeholder={`Your answer for this ${currentQuestion.type} question...`}
                className="w-full p-3 border-0 bg-transparent focus:outline-none focus:ring-0 font-normal text-sm h-48 resize-y"
              />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-4">
        <Button
          onClick={() => setCurrentIndex((i) => i - 1)}
          disabled={currentIndex === 0}
          variant="outline"
          className="gap-2"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>

        <div className="hidden sm:flex gap-1">
          {questions.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Go to question ${idx + 1}${answers[idx] ? " (answered)" : ""}`}
              aria-current={idx === currentIndex ? "step" : undefined}
              className={`h-2 rounded-full transition-all ${
                idx === currentIndex
                  ? "w-8 bg-primary"
                  : answers[idx]
                    ? "w-2 bg-primary/50"
                    : "w-2 bg-border"
              }`}
            />
          ))}
        </div>

        {isLastQuestion ? (
          <Button
            onClick={handleFinish}
            disabled={answeredCount === 0 || submitting}
            className="gap-2 bg-primary hover:bg-primary/90"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Grading...
              </>
            ) : (
              <>
                Finish &amp; get feedback
                <ChevronRight className="h-4 w-4" />
              </>
            )}
          </Button>
        ) : (
          <Button
            onClick={() => setCurrentIndex((i) => i + 1)}
            className="gap-2 bg-primary hover:bg-primary/90"
          >
            {answered ? "Next" : "Skip"}
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

function InterviewResults({ result, company, job, onDone }) {
  return (
    <div className="space-y-6">
      <Card className="border border-border shadow-md">
        <CardHeader>
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-primary" aria-hidden="true" />
            <div>
              <CardTitle className="text-2xl">Interview feedback</CardTitle>
              <CardDescription>
                {company} – {job.title}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-4xl font-bold">{Math.round(result.quizScore)}%</p>
            <Progress value={result.quizScore} className="h-2 mt-2" aria-label="Overall score" />
          </div>
          {result.improvementTip && (
            <p className="text-muted-foreground leading-relaxed">{result.improvementTip}</p>
          )}
        </CardContent>
      </Card>

      {result.questions.map((q, idx) => (
        <Card key={idx} className="border border-border">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-4">
              <CardTitle className="text-base leading-snug">
                {idx + 1}. {q.question}
              </CardTitle>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs ${VERDICT_STYLES[q.verdict] ?? ""}`}
                >
                  {q.verdict?.replace("-", " ")}
                </span>
                <span className="text-sm font-semibold">{q.score}/10</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {q.strengths?.length > 0 && (
              <div>
                <p className="font-medium text-green-300">What worked</p>
                <ul className="list-disc pl-5 text-muted-foreground">
                  {q.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {q.improvements?.length > 0 && (
              <div>
                <p className="font-medium text-yellow-300">To improve</p>
                <ul className="list-disc pl-5 text-muted-foreground">
                  {q.improvements.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {q.answer && (
              <details>
                <summary className="cursor-pointer text-primary">Show a strong sample answer</summary>
                <p className="mt-2 text-muted-foreground whitespace-pre-wrap">{q.answer}</p>
              </details>
            )}
          </CardContent>
        </Card>
      ))}

      <Button onClick={onDone} className="gap-2">
        <ChevronLeft className="h-4 w-4" />
        Back to companies
      </Button>
    </div>
  );
}
