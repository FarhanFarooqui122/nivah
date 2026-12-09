import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import {
  boundedString,
  isRecord,
  readJsonBody,
  safeInternalPath,
  MAX_NOTIFICATION_MESSAGE_LENGTH,
  MAX_NOTIFICATION_TITLE_LENGTH,
} from "@/lib/security";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, read: false },
  });

  return NextResponse.json({ notifications, unreadCount });
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const limited = checkRateLimit(
    `notification-create:${user.id}`,
    RATE_LIMITS.notificationCreate.limit,
    RATE_LIMITS.notificationCreate.windowMs,
  );
  if (limited) return limited;

  const body = await readJsonBody(request);
  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: body.status });
  }
  if (!isRecord(body.data)) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const type = boundedString(body.data.type, 50);
  const title = boundedString(body.data.title, MAX_NOTIFICATION_TITLE_LENGTH);
  if (!type || !title) {
    return NextResponse.json(
      { error: `type and title are required (title max ${MAX_NOTIFICATION_TITLE_LENGTH} characters)` },
      { status: 400 },
    );
  }

  let message: string | null = null;
  if (body.data.message !== undefined && body.data.message !== null) {
    if (
      typeof body.data.message !== "string" ||
      body.data.message.trim().length > MAX_NOTIFICATION_MESSAGE_LENGTH
    ) {
      return NextResponse.json(
        { error: `Message must be ${MAX_NOTIFICATION_MESSAGE_LENGTH} characters or fewer` },
        { status: 400 },
      );
    }
    message = body.data.message.trim() || null;
  }

  let link: string | null = null;
  if (body.data.link !== undefined && body.data.link !== null) {
    link = safeInternalPath(body.data.link);
    if (!link) {
      return NextResponse.json({ error: "Link must be an internal path" }, { status: 400 });
    }
  }

  const notification = await prisma.notification.create({
    data: {
      userId: user.id,
      type,
      title,
      message,
      link,
    },
  });

  return NextResponse.json({ notification }, { status: 201 });
}
