"use client";

import { useEffect } from "react";
import { NivahError } from "@/components/dashboard/Error";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const message =
    process.env.NODE_ENV === "development"
      ? error.message || "Something went wrong"
      : "Something went wrong while loading this page. Please try again.";

  return <NivahError message={message} onRetry={reset} />;
}
