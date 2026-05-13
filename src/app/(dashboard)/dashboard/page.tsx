import { Activity, Users, Zap } from "lucide-react";
import { prisma } from "@/lib/db";
import { getDashboardContext } from "@/lib/dashboard/context";
import { PLAN_LIMITS } from "@/lib/plan-limits";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export default async function DashboardHomePage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization) {
    return null;
  }

  const orgId = ctx.organization.id;
  const [memberCount, pendingInvites, recentLogs] = await Promise.all([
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
  ]);

  const plan = ctx.subscription?.plan ?? "free";
  const limit = PLAN_LIMITS[plan].maxMembers;
  const usageLabel =
    limit === Number.POSITIVE_INFINITY ? `${memberCount} members` : `${memberCount} / ${limit} members`;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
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
            <CardTitle className="text-sm font-medium">Activity</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recentLogs.length}</div>
            <p className="text-xs text-muted-foreground">Recent events (sample window)</p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Workspace activity</CardTitle>
          <CardDescription>Audit-style trail of important workspace events.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {recentLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity yet — invite someone to get started.</p>
          ) : (
            recentLogs.map((log) => (
              <div key={log.id}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{log.action.replace(/\./g, " · ")}</span>
                  <span className="text-xs text-muted-foreground">
                    {log.createdAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {log.user?.fullName ?? log.user?.email ?? "System"}
                </p>
                <Separator className="my-3" />
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
