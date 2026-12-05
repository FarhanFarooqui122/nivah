import { describe, it, expect } from "vitest";
import { chunkText } from "./chunker";

describe("chunkText", () => {
  it("splits text into chunks of max size", () => {
    const text = "a".repeat(2500);
    const chunks = chunkText(text);
    expect(chunks.length).toBe(3);
    expect(chunks[0].content.length).toBeLessThanOrEqual(1000);
  });

  it("returns one chunk for short text", () => {
    const text = "Hello world";
    const chunks = chunkText(text);
    expect(chunks.length).toBe(1);
    expect(chunks[0].content).toBe("Hello world");
  });

  it("returns empty array for empty text", () => {
    expect(chunkText("")).toEqual([]);
  });

  it("preserves whitespace in chunks", () => {
    const chunks = chunkText("   ");
    expect(chunks.length).toBe(1);
    expect(chunks[0].content).toBe("   ");
  });

  it("produces overlapping chunks", () => {
    const text = "a".repeat(1600);
    const chunks = chunkText(text);
    expect(chunks.length).toBe(2);
    expect(chunks[0].content.length).toBe(1000);
    expect(chunks[1].content.length).toBe(800);
  });

  it("numbers chunks sequentially", () => {
    const text = "a".repeat(2500);
    const chunks = chunkText(text);
    expect(chunks[0].chunkIndex).toBe(0);
    expect(chunks[1].chunkIndex).toBe(1);
    expect(chunks[2].chunkIndex).toBe(2);
  });

  it("handles text equal to chunk size", () => {
    const text = "a".repeat(1000);
    const chunks = chunkText(text);
    expect(chunks.length).toBe(1);
    expect(chunks[0].content).toBe(text);
  });

  it("tracks charCount correctly", () => {
    const text = "Hello world";
    const chunks = chunkText(text);
    expect(chunks[0].charCount).toBe(11);
  });

  it("handles text just over the chunk size", () => {
    const text = "a".repeat(1001);
    const chunks = chunkText(text);
    expect(chunks.length).toBe(2);
    expect(chunks[0].content.length).toBe(1000);
    expect(chunks[1].content.length).toBe(201);
  });

  it("starts each chunk with the previous chunk's tail", () => {
    const text = "0123456789".repeat(500);
    const chunks = chunkText(text);

    for (let i = 1; i < chunks.length; i++) {
      expect(chunks[i].content.slice(0, 200)).toBe(chunks[i - 1].content.slice(-200));
    }
  });

  it("reaches the end of the input", () => {
    const text = "x".repeat(4500);
    const chunks = chunkText(text);
    expect(chunks[chunks.length - 1].content.endsWith("x")).toBe(true);
    expect(chunks.reduce((total, chunk) => total + chunk.charCount, 0)).toBeGreaterThanOrEqual(
      text.length
    );
  });
});
