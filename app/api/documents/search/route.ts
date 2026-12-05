import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import {
  isRecord,
  readJsonBody,
  MAX_SEARCH_QUERY_LENGTH,
} from "@/lib/security";

const MAX_RESULTS = 50;
const MAX_SNIPPET_LENGTH = 300;

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const limited = checkRateLimit(`search:${user.id}`, RATE_LIMITS.search.limit, RATE_LIMITS.search.windowMs);
  if (limited) return limited;

  try {
    const body = await readJsonBody(request);
    if (!body.ok) {
      return NextResponse.json({ error: body.error }, { status: body.status });
    }
    if (!isRecord(body.data)) {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const q = body.data.q;
    if (typeof q !== "string" || q.trim().length === 0) {
      return NextResponse.json({ results: [] });
    }
    if (q.trim().length > MAX_SEARCH_QUERY_LENGTH) {
      return NextResponse.json(
        { error: `Query must be ${MAX_SEARCH_QUERY_LENGTH} characters or fewer` },
        { status: 400 },
      );
    }

    const query = q.trim();

    const documents = await prisma.document.findMany({
      where: {
        userId: user.id,
        OR: [
          {
            title: {
              contains: query,
              mode: "insensitive",
            },
          },
          {
            textContent: {
              contains: query,
              mode: "insensitive",
            },
          },
        ],
      },
      orderBy: {
        createdAt: "desc",
      },
      take: MAX_RESULTS,
      select: {
        id: true,
        title: true,
        fileName: true,
        fileType: true,
        fileSize: true,
        fileUrl: true,
        textContent: true,
        summary: true,
        createdAt: true,
        workspaceId: true,
      },
    });

    // The UI only renders a short snippet, so don't ship full document text.
    const results = documents.map((document) => ({
      ...document,
      textContent: document.textContent
        ? document.textContent.slice(0, MAX_SNIPPET_LENGTH)
        : null,
    }));

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}