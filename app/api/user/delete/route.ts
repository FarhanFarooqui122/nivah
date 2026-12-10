import { auth } from "@clerk/nextjs/server";
import { clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

export async function POST() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const limited = checkRateLimit(
    `account-delete:${user.id}`,
    RATE_LIMITS.accountDelete.limit,
    RATE_LIMITS.accountDelete.windowMs,
  );
  if (limited) return limited;

  try {
    await prisma.user.delete({ where: { id: user.id } });

    const client = await clerkClient();
    await client.users.deleteUser(userId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Delete Account] Failed:", error);
    return NextResponse.json({ error: "Failed to delete account" }, { status: 500 });
  }
}
