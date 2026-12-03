"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Copy, Download, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateCoverLetter } from "@/actions/cover-letter";
import { unwrapActionResult } from "@/lib/action-client";

// The markdown editor is large and browser-only; load it on demand.
const MDEditor = dynamic(() => import("@uiw/react-md-editor"), {
  ssr: false,
  loading: () => <div className="h-[700px] animate-pulse rounded-md bg-muted/30" />,
});

export default function CoverLetterPreview({ id, content: initialContent, fileName }) {
  const [content, setContent] = useState(initialContent ?? "");
  const [savedContent, setSavedContent] = useState(initialContent ?? "");
  const [saving, setSaving] = useState(false);
  const dirty = content !== savedContent;

  const handleSave = async () => {
    setSaving(true);
    try {
      unwrapActionResult(await updateCoverLetter(id, content));
      setSavedContent(content);
      toast.success("Cover letter saved");
    } catch (error) {
      toast.error(error.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName || "cover-letter"}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="py-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={handleSave} disabled={!dirty || saving} className="gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {dirty ? "Save changes" : "Saved"}
        </Button>
        <Button variant="outline" onClick={handleCopy} className="gap-2">
          <Copy className="h-4 w-4" />
          Copy
        </Button>
        <Button variant="outline" onClick={handleDownload} className="gap-2">
          <Download className="h-4 w-4" />
          Download .md
        </Button>
      </div>
      <div data-color-mode="dark">
        <MDEditor value={content} onChange={(v) => setContent(v ?? "")} height={700} />
      </div>
    </div>
  );
}
