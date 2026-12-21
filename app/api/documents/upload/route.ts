import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { extractText } from "@/lib/extract-text";
import { chunkText } from "@/lib/chunker";
import { generateEmbeddings, toVectorLiteral } from "@/lib/embeddings";
import { createNotification } from "@/lib/notifications";
import { MAX_FILE_SIZE, MAX_FILE_SIZE_MB, isAllowedUpload } from "@/lib/upload-limits";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { PLANS } from "@/lib/plans";
import {
  boundedString,
  MAX_FILE_NAME_LENGTH,
  MAX_TITLE_LENGTH,
} from "@/lib/security";

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const limited = checkRateLimit(`upload:${user.id}`, RATE_LIMITS.upload.limit, RATE_LIMITS.upload.windowMs);
  if (limited) return limited;

  try {
    const formData = await request.formData();
    const fileValue = formData.get("file");
    const file = fileValue instanceof File ? fileValue : null;
    const rawTitle = formData.get("title");
    const rawWorkspaceId = formData.get("workspaceId");

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "File is empty" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large (max ${MAX_FILE_SIZE_MB}MB)` },
        { status: 400 },
      );
    }

    let title: string;
    if (rawTitle !== null) {
      const bounded = boundedString(rawTitle, MAX_TITLE_LENGTH);
      if (!bounded) {
        return NextResponse.json(
          { error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer` },
          { status: 400 },
        );
      }
      title = bounded;
    } else {
      title = (file.name.replace(/\.[^/.]+$/, "") || "Untitled").slice(0, MAX_TITLE_LENGTH);
    }

    let workspaceId: string | null = null;
    if (rawWorkspaceId !== null) {
      if (typeof rawWorkspaceId !== "string" || !rawWorkspaceId.trim()) {
        return NextResponse.json({ error: "Invalid workspaceId" }, { status: 400 });
      }
      workspaceId = rawWorkspaceId.trim();
    }

    const fileName = file.name.trim().slice(0, MAX_FILE_NAME_LENGTH) || "upload";

    if (!isAllowedUpload(fileName, file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Upload a PDF, DOCX, text or image file." },
        { status: 400 },
      );
    }

    if (workspaceId) {
      const workspace = await prisma.workspace.findFirst({
        where: { id: workspaceId, userId: user.id },
      });
      if (!workspace) {
        return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
      }
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const textContent = await extractText(buffer, file.type, fileName);

    // Lock the user's row while checking usage and inserting the document. The
    // inserted row reserves its bytes before another upload can pass the check.
    const plan = user.plan === "pro" ? PLANS.PRO : PLANS.FREE;
    const document = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.id} FOR UPDATE`;

      const storage = await tx.document.aggregate({
        _sum: { fileSize: true },
        where: { userId: user.id },
      });
      const usedBytes = storage._sum.fileSize ?? 0;
      if (usedBytes + file.size > plan.storageLimit) return null;

      const created = await tx.document.create({
        data: {
          title,
          fileName,
          fileType: file.type || "application/octet-stream",
          fileSize: file.size,
          fileUrl: "",
          fileBlob: buffer,
          textContent,
          userId: user.id,
          workspaceId: workspaceId || null,
        },
      });

      return tx.document.update({
        where: { id: created.id },
        data: { fileUrl: `/api/documents/${created.id}/file` },
      });
    });

    if (!document) {
      return NextResponse.json(
        { error: `Storage limit reached (${plan.storageLabel} on the ${plan.name} plan). Delete documents or upgrade to Pro for more storage.` },
        { status: 413 },
      );
    }

    let chunkCount = 0;

    try {
      if (textContent && textContent.length > 0) {
        const chunks = chunkText(textContent);
        chunkCount = chunks.length;

        const embeddings = await generateEmbeddings(
          chunks.map((chunk) => chunk.content)
        );

        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          const embedding = embeddings[i];
          const id = `chunk_${document.id}_${chunk.chunkIndex}`;
          if (embedding) {
            await prisma.$executeRaw`
              INSERT INTO "DocumentChunk" ("id", "documentId", "content", "chunkIndex", "charCount", "embedding", "embeddingVector", "createdAt")
              VALUES (${id}, ${document.id}, ${chunk.content}, ${chunk.chunkIndex}, ${chunk.charCount}, ${JSON.stringify(embedding)}::jsonb, ${toVectorLiteral(embedding)}::vector, NOW())
            `;
          } else {
            await prisma.$executeRaw`
              INSERT INTO "DocumentChunk" ("id", "documentId", "content", "chunkIndex", "charCount", "createdAt")
              VALUES (${id}, ${document.id}, ${chunk.content}, ${chunk.chunkIndex}, ${chunk.charCount}, NOW())
            `;
          }
        }
      }
    } catch (chunkError) {
      console.error("[Upload] Chunking failed:", chunkError);
      await prisma.document
        .delete({
          where: { id: document.id },
        })
        .catch(() => {});
      throw chunkError;
    }

    await createNotification(
      user.id,
      "upload_complete",
      `"${document.title}" uploaded`,
      `Successfully uploaded and indexed ${chunkCount} chunks`,
      `/dashboard/documents/${document.id}`
    );

    // Select fields explicitly — returning the raw row would serialize
    // fileBlob (the whole binary) and textContent into the JSON response.
    const saved = await prisma.document.findUnique({
      where: { id: document.id },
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

    return NextResponse.json({ document: saved }, { status: 201 });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
