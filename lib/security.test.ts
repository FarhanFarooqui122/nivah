import { describe, expect, it } from "vitest";
import {
  MAX_JSON_BODY_BYTES,
  boundedString,
  isRecord,
  normalizeTopK,
  readJsonBody,
  safeInternalPath,
} from "./security";

function jsonRequest(body: string, headers?: Record<string, string>) {
  return new Request("http://localhost/api/test", {
    method: "POST",
    body,
    headers,
  });
}

describe("readJsonBody", () => {
  it("parses a valid JSON body", async () => {
    await expect(readJsonBody(jsonRequest('{"ok":true}'))).resolves.toEqual({
      ok: true,
      data: { ok: true },
    });
  });

  it("rejects malformed JSON", async () => {
    await expect(readJsonBody(jsonRequest("{"))).resolves.toEqual({
      ok: false,
      status: 400,
      error: "Invalid JSON body",
    });
  });

  it("rejects an oversized Content-Length before reading", async () => {
    const request = jsonRequest("{}", {
      "content-length": String(MAX_JSON_BODY_BYTES + 1),
    });

    await expect(readJsonBody(request)).resolves.toEqual({
      ok: false,
      status: 413,
      error: "Request body too large",
    });
  });

  it("rejects a body larger than the limit", async () => {
    const request = jsonRequest("a".repeat(MAX_JSON_BODY_BYTES + 1));

    await expect(readJsonBody(request)).resolves.toEqual({
      ok: false,
      status: 413,
      error: "Request body too large",
    });
  });

  it("rejects an invalid Content-Length", async () => {
    const request = jsonRequest("{}", { "content-length": "abc" });

    await expect(readJsonBody(request)).resolves.toEqual({
      ok: false,
      status: 400,
      error: "Invalid Content-Length",
    });
  });

  it("measures the in-memory body in UTF-8 bytes", async () => {
    const oversizedButShort = `"${"é".repeat(MAX_JSON_BODY_BYTES / 2 + 1)}"`;
    const request = {
      headers: new Headers(),
      text: async () => oversizedButShort,
    } as Request;

    expect(oversizedButShort.length).toBeLessThan(MAX_JSON_BODY_BYTES);
    await expect(readJsonBody(request)).resolves.toEqual({
      ok: false,
      status: 413,
      error: "Request body too large",
    });
  });
});

describe("isRecord", () => {
  it("accepts plain objects", () => {
    expect(isRecord({ a: 1 })).toBe(true);
  });

  it("rejects arrays, null and primitives", () => {
    expect(isRecord([])).toBe(false);
    expect(isRecord(null)).toBe(false);
    expect(isRecord("text")).toBe(false);
    expect(isRecord(42)).toBe(false);
  });
});

describe("boundedString", () => {
  it("trims strings within the limit", () => {
    expect(boundedString("  hello  ", 10)).toBe("hello");
  });

  it("rejects blank, non-string and overlong values", () => {
    expect(boundedString("   ", 10)).toBeNull();
    expect(boundedString(42, 10)).toBeNull();
    expect(boundedString("hello world", 5)).toBeNull();
  });
});

describe("safeInternalPath", () => {
  it("accepts internal paths", () => {
    expect(safeInternalPath("/dashboard/documents/1")).toBe("/dashboard/documents/1");
  });

  it("rejects external, protocol-relative and control-character paths", () => {
    expect(safeInternalPath("https://evil.example")).toBeNull();
    expect(safeInternalPath("//evil.example")).toBeNull();
    expect(safeInternalPath("javascript:alert(1)")).toBeNull();
    expect(safeInternalPath("/dashboard\nSet-Cookie: x")).toBeNull();
    expect(safeInternalPath("/dashboard\\..\\evil.example")).toBeNull();
  });
});

describe("normalizeTopK", () => {
  it("floors positive numbers and caps them", () => {
    expect(normalizeTopK(10.9)).toBe(10);
    expect(normalizeTopK(500)).toBe(50);
  });

  it("falls back for missing or invalid values", () => {
    expect(normalizeTopK(undefined)).toBe(10);
    expect(normalizeTopK("5")).toBe(10);
    expect(normalizeTopK(Number.NaN)).toBe(10);
    expect(normalizeTopK(-1)).toBe(10);
    expect(normalizeTopK(0)).toBe(10);
  });
});
