import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export async function logActivity(
  organizationId: string,
  userId: string | null,
  action: string,
  metadata?: Record<string, unknown>,
) {
  await prisma.activityLog.create({
    data: {
      organizationId,
      userId,
      action,
      metadata: metadata ? (metadata as Prisma.InputJsonValue) : undefined,
    },
  });
}
