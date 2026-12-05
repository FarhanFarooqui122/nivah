import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isCrossSiteRequest(request: NextRequest): boolean {
  // Modern browsers send Sec-Fetch-Site on every request.
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;

  // Fall back to comparing Origin with the request host when present.
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    return new URL(origin).host !== request.nextUrl.host;
  } catch {
    return true;
  }
}

export default clerkMiddleware(async (_auth, request) => {
  if (MUTATING_METHODS.has(request.method) && isCrossSiteRequest(request)) {
    return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
  }
});

export const config = {
  matcher: [
    "/((?!_next|.*\\..*).*)",
    "/",
    "/(api|trpc)(.*)",
  ],
};
