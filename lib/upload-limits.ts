export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export const MAX_FILE_SIZE_MB = Math.floor(MAX_FILE_SIZE / (1024 * 1024));

export const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  "pdf",
  "docx",
  "txt",
  "text",
  "md",
  "markdown",
  "png",
  "jpg",
  "jpeg",
  "webp",
]);

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

export function isAllowedUpload(fileName: string, mimeType: string): boolean {
  const extension = fileName.toLowerCase().split(".").pop() || "";
  if (ALLOWED_UPLOAD_EXTENSIONS.has(extension)) return true;

  return ALLOWED_UPLOAD_MIME_TYPES.has((mimeType || "").toLowerCase());
}
