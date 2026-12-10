import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { isRecord, readJsonBody } from "@/lib/security";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const limited = checkRateLimit(
    `preferences:${user.id}`,
    RATE_LIMITS.preferences.limit,
    RATE_LIMITS.preferences.windowMs,
  );
  if (limited) return limited;

  const body = await readJsonBody(request);
  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: body.status });
  }
  if (!isRecord(body.data)) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { emailNotifications, autoSyncAiMemory } = body.data;

  const data: Record<string, boolean> = {};
  if (typeof emailNotifications === "boolean") data.emailNotifications = emailNotifications;
  if (typeof autoSyncAiMemory === "boolean") data.autoSyncAiMemory = autoSyncAiMemory;

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields provided" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data,
  });

  return NextResponse.json({ success: true });
}
