import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cn, formatBytes, formatDate, formatRelativeTime } from "./utils";

describe("cn", () => {
  it("joins class names", () => {
    expect(cn("px-2", "text-sm")).toBe("px-2 text-sm");
  });

  it("drops falsy values", () => {
    expect(cn("px-2", false, null, undefined, "", "text-sm")).toBe("px-2 text-sm");
  });

  it("lets later tailwind classes win conflicts", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
  });
});

describe("formatBytes", () => {
  it("formats zero", () => {
    expect(formatBytes(0)).toBe("0 Bytes");
  });

  it("formats whole and fractional units", () => {
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(1024 * 1024)).toBe("1 MB");
    expect(formatBytes(5 * 1024 ** 3)).toBe("5 GB");
  });

  it("honours the decimals argument", () => {
    expect(formatBytes(1536, 0)).toBe("2 KB");
    expect(formatBytes(1536, 3)).toBe("1.5 KB");
    expect(formatBytes(1536, -1)).toBe("2 KB");
  });

  it("falls back to zero for invalid sizes", () => {
    expect(formatBytes(-1)).toBe("0 Bytes");
    expect(formatBytes(Number.NaN)).toBe("0 Bytes");
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe("0 Bytes");
  });

  it("formats sub-byte values", () => {
    expect(formatBytes(0.5)).toBe("0.5 Bytes");
  });

  it("caps at the largest known unit", () => {
    expect(formatBytes(1024 ** 6)).toBe("1024 PB");
  });
});

describe("formatDate", () => {
  it("formats a Date in US English", () => {
    expect(formatDate(new Date(2026, 11, 6))).toBe("Dec 6, 2026");
  });

  it("accepts an ISO-like string without a timezone", () => {
    expect(formatDate("2026-01-01T12:00:00")).toBe("Jan 1, 2026");
  });

  it("returns a placeholder for an invalid date", () => {
    expect(formatDate("not-a-date")).toBe("—");
  });
});

describe("formatRelativeTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-06T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("formats recent timestamps", () => {
    expect(formatRelativeTime(new Date("2026-12-06T11:59:30Z"))).toBe("just now");
    expect(formatRelativeTime(new Date("2026-12-06T11:30:00Z"))).toBe("30m ago");
    expect(formatRelativeTime(new Date("2026-12-06T09:00:00Z"))).toBe("3h ago");
    expect(formatRelativeTime(new Date("2026-12-03T12:00:00Z"))).toBe("3d ago");
  });

  it("accepts an explicit reference time", () => {
    expect(
      formatRelativeTime(
        "2026-12-06T11:30:00Z",
        new Date("2026-12-06T12:00:00Z")
      )
    ).toBe("30m ago");
  });

  it("returns a placeholder for an invalid timestamp", () => {
    expect(formatRelativeTime("not-a-date")).toBe("—");
  });
});
