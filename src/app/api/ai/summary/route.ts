import { prisma } from "@/lib/db";
import { requireAiAccess } from "@/lib/ai/guard";
import { generateText, isAiConfigured } from "@/lib/ai/gemini";
import { logAiUsage } from "@/lib/ai/usage";
import { activitySummarySchema } from "@/lib/validations/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!isAiConfigured()) {
      return Response.json({ error: "AI is not configured. Set GEMINI_API_KEY." }, { status: 503 });
    }

    const auth = await requireAiAccess();
    const body = await req.json().catch(() => ({}));
    const parsed = activitySummarySchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }

    const since = new Date(Date.now() - parsed.data.days * 24 * 60 * 60 * 1000);

    const [logs, invites, members, subscription] = await Promise.all([
      prisma.activityLog.findMany({
        where: { organizationId: auth.organizationId, createdAt: { gte: since } },
        orderBy: { createdAt: "desc" },
        include: { user: true },
        take: 100,
      }),
      prisma.invite.findMany({
        where: { organizationId: auth.organizationId, createdAt: { gte: since } },
      }),
      prisma.membership.findMany({
        where: { organizationId: auth.organizationId, createdAt: { gte: since } },
        include: { user: true },
      }),
      prisma.subscription.findUnique({ where: { organizationId: auth.organizationId } }),
    ]);

    const payload = JSON.stringify(
      {
        periodDays: parsed.data.days,
        plan: subscription?.plan ?? "free",
        activityCount: logs.length,
        newMembers: members.length,
        invitesSent: invites.length,
        events: logs.map((l) => ({
          action: l.action,
          at: l.createdAt.toISOString(),
          user: l.user?.email ?? "system",
          metadata: l.metadata,
        })),
      },
      null,
      2,
    );

    const summary = await generateText(
      `You summarize workspace audit logs for busy founders. Write 2-4 sentences in plain English.
Highlight invites, member changes, billing/plan changes, and notable patterns. Be specific with counts when available.`,
      `Summarize this workspace activity for the last ${parsed.data.days} days:\n${payload}`,
      { temperature: 0.4, maxOutputTokens: 512 },
    );

    await logAiUsage({
      organizationId: auth.organizationId,
      userId: auth.userId,
      feature: "activity.summary",
      tokensEstimate: Math.ceil(payload.length / 4),
    });

    return Response.json({ summary });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    const status = msg === "Unauthorized" || msg === "Forbidden" ? 401 : 500;
    return Response.json({ error: msg }, { status });
  }
}
