"use client";

import { useState } from "react";
import { Copy, Loader2, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { matchResumeToJob } from "@/actions/career";
import useFetch from "@/hooks/use-fetch";

const IMPORTANCE_STYLES = {
  critical: "bg-red-500/15 text-red-300 border-red-500/30",
  important: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  "nice-to-have": "bg-muted text-muted-foreground border-border",
};

function scoreLabel(score) {
  if (score >= 80) return "Strong match";
  if (score >= 60) return "Good match: a few tweaks will help";
  if (score >= 40) return "Partial match";
  return "Weak match";
}

export default function JobMatch({ hasSavedResume }) {
  const [jobDescription, setJobDescription] = useState("");
  const [useSaved, setUseSaved] = useState(hasSavedResume);
  const [resumeText, setResumeText] = useState("");
  const [result, setResult] = useState(null);
  const { loading, fn: runMatch } = useFetch(matchResumeToJob);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const match = await runMatch({
        jobDescription,
        resumeText: useSaved ? undefined : resumeText,
      });
      setResult(match);
    } catch (error) {
      toast.error(error.message || "Failed to compare");
    }
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Match your resume to a job</h2>
        <p className="text-muted-foreground">
          Paste a job description to see your match score, the keywords you&apos;re missing,
          and how to reword your bullet points for this role.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="job-description">Job description</Label>
          <Textarea
            id="job-description"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            maxLength={10000}
            placeholder="Paste the full job description here..."
            className="h-48"
            required
          />
        </div>

        {hasSavedResume && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={useSaved}
              onChange={(e) => setUseSaved(e.target.checked)}
            />
            Use my saved resume from the Resume Builder
          </label>
        )}

        {!useSaved && (
          <div className="space-y-1.5">
            <Label htmlFor="resume-text">Your resume (plain text)</Label>
            <Textarea
              id="resume-text"
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              maxLength={30000}
              placeholder="Paste your resume text here..."
              className="h-48"
              required
            />
          </div>
        )}

        <Button type="submit" disabled={loading} className="gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Target className="h-4 w-4" />}
          {loading ? "Comparing..." : "Check my match"}
        </Button>
      </form>

      {result && (
        <div className="space-y-4" aria-live="polite">
          <Card className="border border-white/10">
            <CardHeader>
              <CardTitle className="flex items-baseline gap-3">
                <span className="text-4xl font-bold">{Math.round(result.matchScore)}%</span>
                <span className="text-base font-medium text-muted-foreground">
                  {scoreLabel(result.matchScore)}
                </span>
              </CardTitle>
              <Progress value={result.matchScore} className="h-2" aria-label="Match score" />
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{result.summary}</p>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border border-white/10">
              <CardHeader>
                <CardTitle className="text-lg">Keywords you have</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {result.matchedKeywords.length === 0 && (
                  <p className="text-sm text-muted-foreground">None found.</p>
                )}
                {result.matchedKeywords.map((k) => (
                  <Badge
                    key={k}
                    variant="outline"
                    className="bg-green-500/10 text-green-300 border-green-500/30"
                  >
                    {k}
                  </Badge>
                ))}
              </CardContent>
            </Card>

            <Card className="border border-white/10">
              <CardHeader>
                <CardTitle className="text-lg">Gaps</CardTitle>
                <CardDescription>Requirements your resume doesn&apos;t show yet</CardDescription>
              </CardHeader>
              <CardContent>
                {result.gaps.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No major gaps.</p>
                ) : (
                  <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {result.gaps.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {result.missingKeywords.length > 0 && (
            <Card className="border border-white/10">
              <CardHeader>
                <CardTitle className="text-lg">Missing keywords</CardTitle>
                <CardDescription>Only add these if they&apos;re true for you.</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {result.missingKeywords.map((m) => (
                    <li key={m.keyword} className="text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{m.keyword}</span>
                        <Badge variant="outline" className={IMPORTANCE_STYLES[m.importance]}>
                          {m.importance}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">{m.suggestion}</p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {result.bulletRewrites.length > 0 && (
            <Card className="border border-white/10">
              <CardHeader>
                <CardTitle className="text-lg">Suggested bullet rewrites</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {result.bulletRewrites.map((b, i) => (
                  <div key={i} className="rounded-lg border border-white/10 p-3 text-sm">
                    <p className="text-muted-foreground line-through decoration-muted-foreground/50">
                      {b.original}
                    </p>
                    <div className="mt-2 flex items-start justify-between gap-2">
                      <p className="font-medium">{b.improved}</p>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => copy(b.improved)}
                        aria-label="Copy improved bullet"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{b.reason}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
