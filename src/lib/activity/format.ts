import type { ActivityLog, User } from "@prisma/client";

export type ActivityLogWithUser = ActivityLog & { user: User | null };

export function getActivityType(action: string): "invite" | "billing" | "member" | "key" | "settings" | "login" | "ai" {
  if (action.startsWith("invite.")) return "invite";
  if (action.startsWith("billing.") || action.includes("subscription")) return "billing";
  if (action.startsWith("member.")) return "member";
  if (action.startsWith("api_key") || action.includes("key")) return "key";
  if (action.startsWith("ai.")) return "ai";
  if (action.includes("login") || action.includes("signed")) return "login";
  return "settings";
}

export function formatActivityAction(log: ActivityLogWithUser): {
  actor: string;
  initials: string;
  action: string;
  target: string;
} {
  const meta = (log.metadata ?? {}) as Record<string, string>;
  const actor = log.user?.fullName ?? log.user?.email ?? "System";
  const initials = actor
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const parts = log.action.split(".");
  const verb = parts[parts.length - 1]?.replace(/_/g, " ") ?? log.action;
  const target =
    meta.email ??
    meta.name ??
    meta.role ??
    meta.plan ??
    meta.target ??
    meta.slug ??
    "";

  return {
    actor,
    initials: initials || "SY",
    action: verb,
    target: target || log.action.replace(/\./g, " · "),
  };
}

export function groupActivityByDate<T extends { createdAt: Date }>(
  items: T[],
  formatDate: (d: Date) => string,
): Record<string, T[]> {
  return items.reduce<Record<string, T[]>>((acc, item) => {
    const key = formatDate(item.createdAt);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
}

export function relativeTime(date: Date): string {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function activityDateLabel(date: Date): string {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  if (date >= startOfToday) return "Today";
  if (date >= startOfYesterday) return "Yesterday";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
