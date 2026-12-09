import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { deleteDocumentForUser } from "@/lib/delete-document";
import {
  boundedString,
  isRecord,
  readJsonBody,
  MAX_TITLE_LENGTH,
} from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { id } = await params;

  const limited = checkRateLimit(
    `document-write:${user.id}`,
    RATE_LIMITS.documentWrite.limit,
    RATE_LIMITS.documentWrite.windowMs,
  );
  if (limited) return limited;

  const body = await readJsonBody(request);
  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: body.status });
  }
  if (!isRecord(body.data)) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { title, workspaceId } = body.data;
  const data: Record<string, unknown> = {};

  if (title !== undefined) {
    const bounded = boundedString(title, MAX_TITLE_LENGTH);
    if (!bounded) {
      return NextResponse.json(
        { error: `Title is required (max ${MAX_TITLE_LENGTH} characters)` },
        { status: 400 },
      );
    }
    data.title = bounded;
  }

  if (workspaceId !== undefined) {
    if (workspaceId === null) {
      data.workspaceId = null;
    } else if (typeof workspaceId !== "string" || !workspaceId.trim()) {
      return NextResponse.json({ error: "Invalid workspaceId" }, { status: 400 });
    } else {
      const workspace = await prisma.workspace.findFirst({
        where: { id: workspaceId.trim(), userId: user.id },
      });
      if (!workspace) {
        return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
      }
      data.workspaceId = workspaceId.trim();
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields provided" }, { status: 400 });
  }

  const result = await prisma.document.updateMany({
    where: { id, userId: user.id },
    data,
  });

  if (result.count === 0) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const updated = await prisma.document.findUnique({
    where: { id },
    // Skip fileBlob/textContent — the binary can be many MB and clients
    // here only check the status code.
    select: {
      id: true,
      title: true,
      fileName: true,
      fileType: true,
      fileSize: true,
      fileUrl: true,
      workspaceId: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ document: updated });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const { id } = await params;

  const deleted = await deleteDocumentForUser(user.id, id);
  if (!deleted) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
