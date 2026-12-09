"use client";

import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "@/lib/theme-context";
import type { ReactNode } from "react";

export function ThemeWrapper({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>{children}</ThemeProvider>
    </MotionConfig>
  );
}
