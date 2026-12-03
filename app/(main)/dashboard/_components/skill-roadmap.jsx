"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Loader2, Map as MapIcon, RotateCcw, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { generateRoadmap } from "@/actions/career";
import useFetch from "@/hooks/use-fetch";

const PRIORITY_STYLES = {
  high: "bg-red-500/15 text-red-300 border-red-500/30",
  medium: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  low: "bg-muted text-muted-foreground border-border",
};

export default function SkillRoadmap({ initialRoadmap }) {
  const [roadmap, setRoadmap] = useState(initialRoadmap);
  const [targetRole, setTargetRole] = useState(initialRoadmap?.targetRole ?? "");
  const [weeks, setWeeks] = useState(6);
  const { loading, fn: generate } = useFetch(generateRoadmap);

  const handleGenerate = async (e) => {
    e.preventDefault();
    try {
      const result = await generate({ targetRole, weeks });
      setRoadmap(result);
      toast.success("Your roadmap is ready");
    } catch (error) {
      toast.error(error.message || "Failed to create your roadmap");
    }
  };

  return (
    <Card className="mt-8 bg-card/30 border border-white/10">
      <CardHeader>
        <div className="flex items-center gap-2">
          <MapIcon className="h-5 w-5 text-primary" aria-hidden="true" />
          <CardTitle className="text-xl font-bold">Your skill roadmap</CardTitle>
        </div>
        <CardDescription>
          A week-by-week plan to close your skill gaps, based on your profile and this
          industry&apos;s in-demand skills.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <form
          onSubmit={handleGenerate}
          className="flex flex-col gap-3 md:flex-row md:items-end"
        >
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="target-role">Target role (optional)</Label>
            <Input
              id="target-role"
              value={targetRole}
              maxLength={120}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Frontend Engineer"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="roadmap-weeks">Length</Label>
            <select
              id="roadmap-weeks"
              value={weeks}
              onChange={(e) => setWeeks(Number(e.target.value))}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value={4}>4 weeks</option>
              <option value={6}>6 weeks</option>
              <option value={8}>8 weeks</option>
            </select>
          </div>
          <Button type="submit" disabled={loading} className="gap-2">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : roadmap ? (
              <RotateCcw className="h-4 w-4" />
            ) : (
              <Target className="h-4 w-4" />
            )}
            {loading ? "Planning..." : roadmap ? "Regenerate" : "Create my roadmap"}
          </Button>
        </form>

        {roadmap && (
          <div className="space-y-6" aria-live="polite">
            <div>
              <p className="text-lg font-semibold">{roadmap.targetRole}</p>
              <p className="text-muted-foreground">{roadmap.summary}</p>
              {roadmap.updatedAt && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Created {formatDistanceToNow(new Date(roadmap.updatedAt), { addSuffix: true })}
                </p>
              )}
            </div>

            {roadmap.skillGaps?.length > 0 && (
              <div>
                <h3 className="mb-2 font-semibold">Skill gaps</h3>
                <ul className="grid gap-2 md:grid-cols-2">
                  {roadmap.skillGaps.map((gap) => (
                    <li
                      key={gap.skill}
                      className="rounded-lg border border-white/10 bg-white/5 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{gap.skill}</span>
                        <Badge variant="outline" className={PRIORITY_STYLES[gap.priority]}>
                          {gap.priority}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{gap.why}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <ol className="space-y-3">
              {roadmap.weeks?.map((week) => (
                <li
                  key={week.week}
                  className="rounded-lg border border-white/10 bg-white/5 p-4"
                >
                  <p className="text-sm text-primary">Week {week.week}</p>
                  <p className="font-semibold">{week.focus}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {week.tasks.map((task, i) => (
                      <li key={i}>{task}</li>
                    ))}
                  </ul>
                  {week.resources?.length > 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Resources: {week.resources.join(" · ")}
                    </p>
                  )}
                  <p className="mt-2 text-sm">
                    <span className="font-medium">Milestone:</span> {week.milestone}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
