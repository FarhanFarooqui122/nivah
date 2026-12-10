import { NextResponse } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

const SWEEP_INTERVAL_MS = 60_000;
let nextSweepAt = 0;

export const RATE_LIMITS = {
  ask: { limit: 30, windowMs: 60_000 },
  semanticSearch: { limit: 60, windowMs: 60_000 },
  aiActions: { limit: 10, windowMs: 60_000 },
  summarize: { limit: 10, windowMs: 60_000 },
  study: { limit: 120, windowMs: 60_000 },
  upload: { limit: 10, windowMs: 60_000 },
  search: { limit: 60, windowMs: 60_000 },
  reindex: { limit: 10, windowMs: 60_000 },
  studyContent: { limit: 20, windowMs: 60_000 },
  export: { limit: 30, windowMs: 60_000 },
  workspaceCreate: { limit: 20, windowMs: 60_000 },
  notificationCreate: { limit: 30, windowMs: 60_000 },
  documentWrite: { limit: 60, windowMs: 60_000 },
  workspaceWrite: { limit: 60, windowMs: 60_000 },
  chatSessionCreate: { limit: 30, windowMs: 60_000 },
  preferences: { limit: 30, windowMs: 60_000 },
  accountDelete: { limit: 3, windowMs: 60_000 },
  documentDelete: { limit: 60, windowMs: 60_000 },
} as const;

function sweepExpired(now: number) {
  if (now < nextSweepAt) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  nextSweepAt = now + SWEEP_INTERVAL_MS;
}

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  sweepExpired(now);

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs };
  }

  if (bucket.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: bucket.resetAt };
  }

  bucket.count += 1;
  return { allowed: true, remaining: limit - bucket.count, resetAt: bucket.resetAt };
}

export function checkRateLimit(key: string, limit: number, windowMs: number) {
  const result = rateLimit(key, limit, windowMs);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000))),
        },
      },
    );
  }
  return null;
}
