import { prisma } from "@/lib/db";
import { requireAiAccess } from "@/lib/ai/guard";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAiAccess();

    const notifications = await prisma.notification.findMany({
      where: {
        userId: auth.userId,
        OR: [{ organizationId: null }, { organizationId: auth.organizationId }],
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const unreadCount = await prisma.notification.count({
      where: {
        userId: auth.userId,
        readAt: null,
        OR: [{ organizationId: null }, { organizationId: auth.organizationId }],
      },
    });

    return Response.json({ notifications, unreadCount });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unauthorized";
    return Response.json({ error: msg }, { status: 401 });
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await requireAiAccess();
    const body = await req.json();
    const { notificationId, markAllRead } = body as {
      notificationId?: string;
      markAllRead?: boolean;
    };

    if (markAllRead) {
      await prisma.notification.updateMany({
        where: {
          userId: auth.userId,
          readAt: null,
          OR: [{ organizationId: null }, { organizationId: auth.organizationId }],
        },
        data: { readAt: new Date() },
      });
      return Response.json({ ok: true });
    }

    if (!notificationId) {
      return Response.json({ error: "notificationId required" }, { status: 400 });
    }

    await prisma.notification.updateMany({
      where: { id: notificationId, userId: auth.userId },
      data: { readAt: new Date() },
    });

    return Response.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unauthorized";
    return Response.json({ error: msg }, { status: 401 });
  }
}
