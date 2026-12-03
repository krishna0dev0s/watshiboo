"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// Shown when a page throws (for example the AI service or database is down),
// instead of a blank screen.
export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="text-muted-foreground max-w-md">
        We couldn&apos;t load this page. This is usually temporary. Please try again in a
        moment.
      </p>
      <Button onClick={() => reset()}>Try again</Button>
    </div>
  );
}
