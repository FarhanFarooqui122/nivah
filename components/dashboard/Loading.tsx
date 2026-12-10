"use client";

import { cn } from "@/lib/utils";
import { NivahLogo } from "@/components/Icons";

export function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading dashboard"
      className={cn(
        "flex min-h-[60vh] flex-col items-center justify-center border-2 border-[var(--color-border)] bg-zinc-900 p-8"
      )}
    >
      <div aria-hidden="true" className="flex flex-col items-center">
        <NivahLogo className="h-12 w-12" />
        <div className="mt-4 h-1.5 w-32 overflow-hidden bg-zinc-800">
          <div className="h-full w-1/2 animate-pulse bg-purple-500" />
        </div>
      </div>
      <p className="kicker mt-4">Loading...</p>
    </div>
  );
}
