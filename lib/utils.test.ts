import { describe, expect, it } from "vitest";
import { cn, formatBytes } from "./utils";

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
