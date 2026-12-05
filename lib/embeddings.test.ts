import { describe, expect, it } from "vitest";
import {
  EMBEDDING_DIMENSIONS,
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
