import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import {
  boundedString,
  isRecord,
  readJsonBody,
  MAX_WORKSPACE_DESCRIPTION_LENGTH,
  MAX_WORKSPACE_NAME_LENGTH,
} from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function GET(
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

  const workspace = await prisma.workspace.findFirst({
    where: { id, userId: user.id },
    include: {
      _count: { select: { documents: true } },
    },
  });

  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  return NextResponse.json({ workspace });
}

export async function PATCH(
  request: NextRequest,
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

  const limited = checkRateLimit(
    `workspace-write:${user.id}`,
    RATE_LIMITS.workspaceWrite.limit,
    RATE_LIMITS.workspaceWrite.windowMs,
  );
  if (limited) return limited;

  const body = await readJsonBody(request);
  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: body.status });
  }
  if (!isRecord(body.data)) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const data: { name?: string; description?: string | null } = {};

  if (body.data.name !== undefined) {
    const name = boundedString(body.data.name, MAX_WORKSPACE_NAME_LENGTH);
    if (!name) {
      return NextResponse.json(
        { error: `Name is required (max ${MAX_WORKSPACE_NAME_LENGTH} characters)` },
        { status: 400 },
      );
    }
    data.name = name;
  }

  if (body.data.description !== undefined) {
    if (body.data.description === null) {
      data.description = null;
    } else if (
      typeof body.data.description !== "string" ||
      body.data.description.trim().length > MAX_WORKSPACE_DESCRIPTION_LENGTH
    ) {
      return NextResponse.json(
        { error: `Description must be ${MAX_WORKSPACE_DESCRIPTION_LENGTH} characters or fewer` },
        { status: 400 },
      );
    } else {
      data.description = body.data.description.trim() || null;
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields provided" }, { status: 400 });
  }

  const result = await prisma.workspace.updateMany({
    where: { id, userId: user.id },
    data,
  });

  if (result.count === 0) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const updated = await prisma.workspace.findUnique({ where: { id } });

  return NextResponse.json({ workspace: updated });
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

  const limited = checkRateLimit(
    `workspace-write:${user.id}`,
    RATE_LIMITS.workspaceWrite.limit,
    RATE_LIMITS.workspaceWrite.windowMs,
  );
  if (limited) return limited;

  const result = await prisma.workspace.deleteMany({
    where: { id, userId: user.id },
  });

  if (result.count === 0) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
