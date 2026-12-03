"use client";

import { Copy, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

// Controlled editor: the parent keeps the code so it survives switching
// questions. Code isn't executed in the browser; it's graded by the AI when the
// interview is finished.
export default function CodeEditor({ question, value, onChange }) {
  const code = value ?? question.codeTemplate ?? "";

  const handleKeyDown = (e) => {
    // Let Tab indent instead of moving focus. Esc then Tab still leaves the field.
    if (e.key === "Tab" && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      const { selectionStart, selectionEnd } = e.currentTarget;
      const next = `${code.slice(0, selectionStart)}  ${code.slice(selectionEnd)}`;
      onChange(next);
      requestAnimationFrame(() => {
        e.target.selectionStart = e.target.selectionEnd = selectionStart + 2;
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Code copied");
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-border shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Write your solution</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-lg p-1 overflow-hidden border border-border">
            <textarea
              aria-label="Code editor"
              value={code}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              maxLength={8000}
              placeholder="Write your code here..."
              className="w-full bg-transparent p-3 font-mono text-sm h-96 resize-y focus:outline-none"
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={handleCopy} className="gap-2">
              <Copy className="h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onChange(question.codeTemplate || "")}
              className="gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Reset to template
            </Button>
          </div>
        </CardContent>
      </Card>

      {question.expectedOutput && (
        <Card className="border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              Expected output <Badge variant="outline">reference</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap font-mono text-sm text-muted-foreground">
              {question.expectedOutput}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
