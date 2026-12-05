import { describe, expect, it } from "vitest";
import { MAX_FILE_SIZE, MAX_FILE_SIZE_MB, isAllowedUpload } from "./upload-limits";

describe("upload limits", () => {
  it("caps uploads at 10 MB", () => {
    expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
    expect(MAX_FILE_SIZE_MB).toBe(10);
  });

  it("keeps the megabyte label in sync with the byte limit", () => {
    expect(MAX_FILE_SIZE_MB).toBe(Math.floor(MAX_FILE_SIZE / (1024 * 1024)));
  });
});

describe("isAllowedUpload", () => {
  it("accepts supported extensions", () => {
    expect(isAllowedUpload("notes.pdf", "")).toBe(true);
    expect(isAllowedUpload("report.DOCX", "")).toBe(true);
    expect(isAllowedUpload("readme.md", "")).toBe(true);
    expect(isAllowedUpload("photo.jpeg", "")).toBe(true);
  });

  it("accepts supported mime types", () => {
    expect(isAllowedUpload("upload", "application/pdf")).toBe(true);
    expect(isAllowedUpload("upload", "image/webp")).toBe(true);
  });

  it("rejects executables, html and unknown archives", () => {
    expect(isAllowedUpload("malware.exe", "application/octet-stream")).toBe(false);
    expect(isAllowedUpload("page.html", "text/html")).toBe(false);
    expect(isAllowedUpload("archive.zip", "application/zip")).toBe(false);
  });
});
