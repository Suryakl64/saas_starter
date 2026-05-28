import { prisma } from "@/lib/db";

export async function createNotification(params: {
  userId: string;
  organizationId?: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
}) {
  return prisma.notification.create({
    data: {
      userId: params.userId,
      organizationId: params.organizationId,
      type: params.type,
      title: params.title,
      body: params.body,
      link: params.link,
    },
  });
}

export async function notifyOrgMembers(params: {
  organizationId: string;
  excludeUserId?: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
}) {
  const members = await prisma.membership.findMany({
    where: { organizationId: params.organizationId },
    select: { userId: true },
  });

  const userIds = members
    .map((m) => m.userId)
    .filter((id) => id !== params.excludeUserId);

  if (userIds.length === 0) return;

  await prisma.notification.createMany({
    data: userIds.map((userId) => ({
      userId,
      organizationId: params.organizationId,
      type: params.type,
      title: params.title,
      body: params.body,
      link: params.link,
    })),
  });
}
