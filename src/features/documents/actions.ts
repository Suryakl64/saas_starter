"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionUser, ensureDbUser } from "@/lib/auth";
import { resolveActiveOrganization } from "@/lib/dashboard/active-org";
import { chunkText } from "@/lib/ai/chunk";
import { embedText } from "@/lib/ai/gemini";
import {
  STORAGE_BUCKETS,
  downloadFromStorage,
  getStoragePath,
  uploadToStorage,
  deleteFromStorage,
} from "@/lib/storage";
import { logActivity } from "@/lib/activity";
import { notifyOrgMembers } from "@/lib/notifications";

async function requireOrgMember() {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");
  await ensureDbUser(user);

  const { organizationId } = await resolveActiveOrganization(user.id);

  return { user, organizationId };
}

async function extractText(buffer: Buffer, mimeType: string, name: string): Promise<string> {
  if (mimeType === "application/pdf" || name.endsWith(".pdf")) {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    const parsed = await parser.getText();
    return parsed.text ?? "";
  }
  if (
    mimeType.startsWith("text/") ||
    name.endsWith(".md") ||
    name.endsWith(".txt") ||
    name.endsWith(".json")
  ) {
    return buffer.toString("utf-8");
  }
  throw new Error("Unsupported file type. Upload PDF, TXT, or Markdown.");
}

export async function uploadDocumentAction(formData: FormData) {
  const { user, organizationId } = await requireOrgMember();
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) throw new Error("No file provided");
  if (file.size > 10 * 1024 * 1024) throw new Error("File must be under 10MB");

  const buffer = Buffer.from(await file.arrayBuffer());
  const storagePath = getStoragePath(organizationId, file.name);

  await uploadToStorage({
    bucket: STORAGE_BUCKETS.documents,
    path: storagePath,
    file: buffer,
    contentType: file.type || "application/octet-stream",
  });

  const doc = await prisma.uploadedDocument.create({
    data: {
      organizationId,
      userId: user.id,
      name: file.name,
      mimeType: file.type || "application/octet-stream",
      storagePath,
      sizeBytes: file.size,
      status: "processing",
    },
  });

  try {
    const text = await extractText(buffer, file.type, file.name);
    const chunks = chunkText(text);

    for (let i = 0; i < chunks.length; i++) {
      const content = chunks[i]!;
      const embedding = await embedText(content);
      await prisma.documentChunk.create({
        data: {
          documentId: doc.id,
          content,
          chunkIndex: i,
          embedding,
        },
      });
    }

    await prisma.uploadedDocument.update({
      where: { id: doc.id },
      data: { status: "ready" },
    });

    await logActivity(organizationId, user.id, "document.uploaded", {
      name: file.name,
      chunks: chunks.length,
    });

    await notifyOrgMembers({
      organizationId,
      excludeUserId: user.id,
      type: "document",
      title: "New document indexed",
      body: `${file.name} is ready for AI Q&A`,
      link: "/dashboard/documents",
    });
  } catch (err) {
    await prisma.uploadedDocument.update({
      where: { id: doc.id },
      data: { status: "failed" },
    });
    throw err;
  }

  revalidatePath("/dashboard/documents");
  return { documentId: doc.id };
}

export async function deleteDocumentAction(documentId: string) {
  const { user, organizationId } = await requireOrgMember();

  const doc = await prisma.uploadedDocument.findFirst({
    where: { id: documentId, organizationId },
  });
  if (!doc) throw new Error("Document not found");

  await deleteFromStorage(STORAGE_BUCKETS.documents, doc.storagePath);
  await prisma.uploadedDocument.delete({ where: { id: doc.id } });
  await logActivity(organizationId, user.id, "document.deleted", { name: doc.name });
  revalidatePath("/dashboard/documents");
}

export async function reindexDocumentAction(documentId: string) {
  const { organizationId } = await requireOrgMember();

  const doc = await prisma.uploadedDocument.findFirst({
    where: { id: documentId, organizationId },
  });
  if (!doc) throw new Error("Document not found");

  const buffer = await downloadFromStorage(STORAGE_BUCKETS.documents, doc.storagePath);
  const text = await extractText(buffer, doc.mimeType, doc.name);
  const chunks = chunkText(text);

  await prisma.documentChunk.deleteMany({ where: { documentId: doc.id } });

  for (let i = 0; i < chunks.length; i++) {
    const content = chunks[i]!;
    const embedding = await embedText(content);
    await prisma.documentChunk.create({
      data: {
        documentId: doc.id,
        content,
        chunkIndex: i,
        embedding,
      },
    });
  }

  await prisma.uploadedDocument.update({
    where: { id: doc.id },
    data: { status: "ready" },
  });

  revalidatePath("/dashboard/documents");
}
