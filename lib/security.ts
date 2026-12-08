export const MAX_JSON_BODY_BYTES = 1024 * 1024;
export const MAX_QUESTION_LENGTH = 4000;
export const MAX_SEARCH_QUERY_LENGTH = 500;
export const MAX_TITLE_LENGTH = 200;
export const MAX_FILE_NAME_LENGTH = 255;
export const MAX_WORKSPACE_NAME_LENGTH = 100;
export const MAX_WORKSPACE_DESCRIPTION_LENGTH = 500;
export const MAX_NOTIFICATION_TITLE_LENGTH = 200;
export const MAX_NOTIFICATION_MESSAGE_LENGTH = 1000;
export const MAX_NOTIFICATION_LINK_LENGTH = 500;
export const MAX_AI_ACTION_DOCUMENTS = 50;

export type JsonBodyResult =
  | { ok: true; data: unknown }
  | { ok: false; status: 400 | 413; error: string };

export async function readJsonBody(request: Request): Promise<JsonBodyResult> {
  const rawLength = request.headers.get("content-length");
  if (rawLength !== null) {
    const bytes = Number(rawLength);
    if (!Number.isFinite(bytes) || bytes < 0) {
      return { ok: false, status: 400, error: "Invalid Content-Length" };
    }
    if (bytes > MAX_JSON_BODY_BYTES) {
      return { ok: false, status: 413, error: "Request body too large" };
    }
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, status: 400, error: "Invalid request body" };
  }

  if (new TextEncoder().encode(text).length > MAX_JSON_BODY_BYTES) {
    return { ok: false, status: 413, error: "Request body too large" };
  }

  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON body" };
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function boundedString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;

  return trimmed;
}

export function safeInternalPath(
  value: unknown,
  maxLength = MAX_NOTIFICATION_LINK_LENGTH
): string | null {
  if (typeof value !== "string") return null;

  const path = value.trim();
  if (!path || path.length > maxLength) return null;
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  if (path.includes("\\")) return null;
  if (/[\u0000-\u001f\u007f]/.test(path)) return null;

  return path;
}

export function normalizeTopK(value: unknown, fallback = 10, max = 50): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return fallback;
  }

  return Math.min(Math.floor(value), max);
}
