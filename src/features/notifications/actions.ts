"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function markNotificationReadAction(notificationId: string) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  await prisma.notification.updateMany({
    where: { id: notificationId, userId: user.id },
    data: { readAt: new Date() },
  });

  revalidatePath("/dashboard");
}

export async function markAllNotificationsReadAction() {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });

  revalidatePath("/dashboard");
}
