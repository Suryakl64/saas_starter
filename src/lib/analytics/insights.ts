import { prisma } from "@/lib/db";

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export async function getAnalyticsData(organizationId: string) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const [logsThisWeek, logsPrevWeek, aiUsage] = await Promise.all([
    prisma.activityLog.findMany({
      where: { organizationId, createdAt: { gte: weekAgo } },
      include: { user: true },
    }),
    prisma.activityLog.count({
      where: { organizationId, createdAt: { gte: twoWeeksAgo, lt: weekAgo } },
    }),
    prisma.aiUsageLog.count({
      where: { organizationId, createdAt: { gte: weekAgo } },
    }),
  ]);

  const activityByDay: Array<{ date: string; count: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(now);
    day.setDate(day.getDate() - i);
    const start = startOfDay(day);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const count = logsThisWeek.filter((l) => l.createdAt >= start && l.createdAt < end).length;
    activityByDay.push({
      date: start.toLocaleDateString(undefined, { weekday: "short" }),
      count,
    });
  }

  const memberCounts = new Map<string, { name: string; count: number }>();
  for (const log of logsThisWeek) {
    const key = log.userId ?? "system";
    const name = log.user?.fullName ?? log.user?.email ?? "System";
    const cur = memberCounts.get(key) ?? { name, count: 0 };
    cur.count += 1;
    memberCounts.set(key, cur);
  }

  const memberActivity = [...memberCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((m) => ({ name: m.name.split("@")[0] ?? m.name, count: m.count }));

  const totalEvents = logsThisWeek.length;
  const prev = logsPrevWeek || 1;
  const activityChange = Math.round(((totalEvents - prev) / prev) * 100);

  const mostActive = memberActivity[0]?.name ?? "—";

  const insights: string[] = [];
  if (activityChange > 0) {
    insights.push(`Team activity increased ${activityChange}% this week.`);
  } else if (activityChange < 0) {
    insights.push(`Team activity decreased ${Math.abs(activityChange)}% this week.`);
  } else {
    insights.push("Team activity is steady compared to last week.");
  }
  if (mostActive !== "—") {
    insights.push(`Most active member: ${mostActive}.`);
  }
  if (aiUsage > 0) {
    insights.push(`${aiUsage} AI requests this week — consider reviewing usage in billing.`);
  } else {
    insights.push("Try the AI Assistant to draft updates and summarize activity.");
  }
  const inviteCount = logsThisWeek.filter((l) => l.action.startsWith("invite.")).length;
  if (inviteCount > 0) {
    insights.push(`${inviteCount} invite-related events — follow up on pending invites in Team.`);
  }

  return {
    activityByDay,
    memberActivity,
    insights,
    stats: {
      activityChange,
      totalEvents,
      mostActiveMember: mostActive,
      aiUsage,
    },
  };
}
