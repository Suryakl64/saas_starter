import {
  Users,
  CreditCard,
  Key,
  Settings,
  UserPlus,
  LogIn,
  Sparkles,
} from "lucide-react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getDashboardContext } from "@/lib/dashboard/context";
import { isAiConfigured } from "@/lib/ai/gemini";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ActivitySummaryButton } from "@/features/ai/activity-summary-button";
import {
  activityDateLabel,
  formatActivityAction,
  getActivityType,
  relativeTime,
} from "@/lib/activity/format";

const typeConfig = {
  invite: {
    icon: UserPlus,
    color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
  },
  billing: {
    icon: CreditCard,
    color: "bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400",
  },
  member: {
    icon: Users,
    color: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  key: {
    icon: Key,
    color: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
  },
  settings: { icon: Settings, color: "bg-muted text-muted-foreground" },
  login: { icon: LogIn, color: "bg-muted text-muted-foreground" },
  ai: {
    icon: Sparkles,
    color: "bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400",
  },
};

export default async function ActivityPage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization) redirect("/dashboard");

  const logs = await prisma.activityLog.findMany({
    where: { organizationId: ctx.organization.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: true },
  });

  const enriched = logs.map((log) => {
    const formatted = formatActivityAction(log);
    const type = getActivityType(log.action);
    return {
      id: log.id,
      type,
      date: activityDateLabel(log.createdAt),
      time: relativeTime(log.createdAt),
      ...formatted,
    };
  });

  const grouped = enriched.reduce<Record<string, typeof enriched>>((acc, item) => {
    if (!acc[item.date]) acc[item.date] = [];
    acc[item.date].push(item);
    return acc;
  }, {});

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold">Activity</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Audit log for your organization.</p>
        </div>
        <ActivitySummaryButton aiConfigured={isAiConfigured()} />
      </div>

      {enriched.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No activity yet. Invite a teammate or update billing to see events here.
        </p>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([date, items]) => (
            <div key={date}>
              <p className="mb-3 text-xs font-medium text-muted-foreground">{date}</p>
              <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
                {items.map((item, i) => {
                  const cfg = typeConfig[item.type as keyof typeof typeConfig] ?? typeConfig.settings;
                  const Icon = cfg.icon;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center gap-3 px-4 py-3.5 hover:bg-muted/20 ${
                        i < items.length - 1 ? "border-b border-border/40" : ""
                      }`}
                    >
                      <div
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${cfg.color}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <Avatar className="h-6 w-6 shrink-0">
                        <AvatarFallback className="text-[9px]">{item.initials}</AvatarFallback>
                      </Avatar>
                      <p className="flex-1 text-xs">
                        <span className="font-medium">{item.actor}</span>
                        <span className="text-muted-foreground"> {item.action} </span>
                        <span className="font-medium">{item.target}</span>
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">{item.time}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
