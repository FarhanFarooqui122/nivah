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

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const workspaces = await prisma.workspace.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { documents: true } },
    },
  });

  return NextResponse.json({ workspaces });
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const limited = checkRateLimit(
    `workspace-create:${user.id}`,
    RATE_LIMITS.workspaceCreate.limit,
    RATE_LIMITS.workspaceCreate.windowMs,
  );
  if (limited) return limited;

  const body = await readJsonBody(request);
  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: body.status });
  }
  if (!isRecord(body.data)) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const name = boundedString(body.data.name, MAX_WORKSPACE_NAME_LENGTH);
  if (!name) {
    return NextResponse.json(
      { error: `Name is required (max ${MAX_WORKSPACE_NAME_LENGTH} characters)` },
      { status: 400 },
    );
  }

  let description: string | null = null;
  if (body.data.description !== undefined && body.data.description !== null) {
    if (
      typeof body.data.description !== "string" ||
      body.data.description.trim().length > MAX_WORKSPACE_DESCRIPTION_LENGTH
    ) {
      return NextResponse.json(
        { error: `Description must be ${MAX_WORKSPACE_DESCRIPTION_LENGTH} characters or fewer` },
        { status: 400 },
      );
    }
    description = body.data.description.trim() || null;
  }

  const workspace = await prisma.workspace.create({
    data: {
      name,
      description,
      userId: user.id,
    },
  });

  return NextResponse.json({ workspace });
}
