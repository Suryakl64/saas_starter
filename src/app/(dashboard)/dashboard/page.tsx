import Link from "next/link";
import { Activity, Sparkles, Users, Zap } from "lucide-react";
import { prisma } from "@/lib/db";
import { getDashboardContext } from "@/lib/dashboard/context";
import { PLAN_LIMITS } from "@/lib/plan-limits";
import { getAnalyticsData } from "@/lib/analytics/insights";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LiveActivityFeed } from "@/features/dashboard/live-activity-feed";

export default async function DashboardHomePage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization) {
    return null;
  }

  const orgId = ctx.organization.id;
  const [memberCount, pendingInvites, recentLogs, analytics] = await Promise.all([
    prisma.membership.count({ where: { organizationId: orgId } }),
    prisma.invite.count({
      where: { organizationId: orgId, acceptedAt: null, expiresAt: { gt: new Date() } },
    }),
    prisma.activityLog.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { user: true },
    }),
    getAnalyticsData(orgId),
  ]);

  const plan = ctx.subscription?.plan ?? "free";
  const limit = PLAN_LIMITS[plan].maxMembers;
  const usageLabel =
    limit === Number.POSITIVE_INFINITY ? `${memberCount} members` : `${memberCount} / ${limit} members`;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{ctx.organization.name}</h1>
          <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
            <span>/{ctx.organization.slug}</span>
            <span aria-hidden>·</span>
            <Badge variant="secondary" className="capitalize">
              {plan}
            </Badge>
          </div>
        </div>
        <Button asChild variant="secondary" className="gap-2">
          <Link href="/dashboard/assistant">
            <Sparkles className="h-4 w-4" />
            Open AI Assistant
          </Link>
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Team</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{memberCount}</div>
            <p className="text-xs text-muted-foreground">{usageLabel}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending invites</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingInvites}</div>
            <p className="text-xs text-muted-foreground">Outstanding email invitations</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Activity (7d)</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.stats.totalEvents}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.stats.activityChange >= 0 ? "+" : ""}
              {analytics.stats.activityChange}% vs last week
            </p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Workspace activity</CardTitle>
          <CardDescription>Audit-style trail of important workspace events.</CardDescription>
        </CardHeader>
        <CardContent>
          <LiveActivityFeed
            organizationId={orgId}
            initial={recentLogs.map((log) => ({
              id: log.id,
              action: log.action,
              createdAt: log.createdAt.toISOString(),
              actor: log.user?.fullName ?? log.user?.email ?? "System",
            }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
