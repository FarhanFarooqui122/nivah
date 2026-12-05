import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { checkRateLimit, rateLimit } from "./rate-limit";

describe("rateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests up to the limit", () => {
    const key = "test:user1";
    for (let i = 0; i < 3; i++) {
      const result = rateLimit(key, 3, 60_000);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(2 - i);
    }
  });

  it("blocks requests beyond the limit", () => {
    const key = "test:user2";
    rateLimit(key, 2, 60_000);
    rateLimit(key, 2, 60_000);
    const blocked = rateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("resets after the window elapses", () => {
    const key = "test:user3";
    rateLimit(key, 1, 60_000);
    expect(rateLimit(key, 1, 60_000).allowed).toBe(false);

    vi.advanceTimersByTime(61_000);
    expect(rateLimit(key, 1, 60_000).allowed).toBe(true);
  });

  it("tracks keys independently", () => {
    rateLimit("test:a", 1, 60_000);
    expect(rateLimit("test:a", 1, 60_000).allowed).toBe(false);
    expect(rateLimit("test:b", 1, 60_000).allowed).toBe(true);
  });
});

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns null while requests are allowed", () => {
    expect(checkRateLimit("test:check-allow", 1, 60_000)).toBeNull();
  });

  it("returns a 429 response with Retry-After when the limit is exceeded", async () => {
    const key = "test:check-block";
    rateLimit(key, 1, 60_000);

    const response = checkRateLimit(key, 1, 60_000);

    expect(response).not.toBeNull();
    expect(response?.status).toBe(429);
    expect(response?.headers.get("Retry-After")).toBe("60");

    const body = await response?.json();
    expect(body.error).toMatch(/Too many requests/);
  });
});
