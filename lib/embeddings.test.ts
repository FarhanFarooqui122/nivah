import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { embedContent } = vi.hoisted(() => ({ embedContent: vi.fn() }));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { embedContent };
  },
}));

import {
  EMBEDDING_DIMENSIONS,
  generateEmbedding,
  generateEmbeddings,
  toVectorLiteral,
} from "./embeddings";

describe("toVectorLiteral", () => {
  it("formats numbers as a pgvector literal", () => {
    expect(toVectorLiteral([1, 2.5, -3])).toBe("[1,2.5,-3]");
  });

  it("handles an empty vector", () => {
    expect(toVectorLiteral([])).toBe("[]");
  });
});

describe("generateEmbeddings", () => {
  it("expects 3072-dimensional vectors", () => {
    expect(EMBEDDING_DIMENSIONS).toBe(3072);
  });

  it("returns an empty array for an empty batch", async () => {
    await expect(generateEmbeddings([])).resolves.toEqual([]);
  });

  it("keeps the output aligned with the input", async () => {
    await expect(generateEmbeddings(["", "   "])).resolves.toEqual([null, null]);
  });
});

describe("generateEmbedding", () => {
  beforeEach(() => {
    embedContent.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns null for blank text without calling the API", async () => {
    await expect(generateEmbedding("   ")).resolves.toBeNull();
    expect(embedContent).not.toHaveBeenCalled();
  });

  it("returns the vector when the API returns the expected dimensions", async () => {
    const values = Array.from({ length: EMBEDDING_DIMENSIONS }, (_, index) => index / 1000);
    embedContent.mockResolvedValue({ embeddings: [{ values }] });

    await expect(generateEmbedding("hello")).resolves.toBe(values);
  });

  it("rejects vectors with the wrong length", async () => {
    embedContent.mockResolvedValue({ embeddings: [{ values: [1, 2, 3] }] });

    await expect(generateEmbedding("hello")).resolves.toBeNull();
  });

  it("rejects vectors containing non-finite values", async () => {
    const values = Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0);
    values[42] = Number.NaN;
    embedContent.mockResolvedValue({ embeddings: [{ values }] });

    await expect(generateEmbedding("hello")).resolves.toBeNull();
  });

  it("returns null when the API throws", async () => {
    embedContent.mockRejectedValue(new Error("boom"));

    await expect(generateEmbedding("hello")).resolves.toBeNull();
  });
});
