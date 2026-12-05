import { describe, expect, it } from "vitest";
import { MAX_FILE_SIZE, MAX_FILE_SIZE_MB } from "./upload-limits";

describe("upload limits", () => {
  it("caps uploads at 10 MB", () => {
    expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
    expect(MAX_FILE_SIZE_MB).toBe(10);
  });

  it("keeps the megabyte label in sync with the byte limit", () => {
    expect(MAX_FILE_SIZE_MB).toBe(Math.floor(MAX_FILE_SIZE / (1024 * 1024)));
  });
});
