import { prisma } from "@/lib/db";

export async function buildWorkspaceContext(organizationId: string): Promise<string> {
  const [org, members, invites, logs, subscription] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId } }),
    prisma.membership.findMany({
      where: { organizationId },
      include: { user: true },
      take: 20,
    }),
    prisma.invite.findMany({
      where: { organizationId, acceptedAt: null },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.activityLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { user: true },
    }),
    prisma.subscription.findUnique({ where: { organizationId } }),
  ]);

  if (!org) return "Workspace not found.";

  const memberLines = members
    .map((m) => `- ${m.user.fullName ?? m.user.email} (${m.role})`)
    .join("\n");

  const inviteLines = invites
    .map((i) => `- ${i.email} as ${i.role}, expires ${i.expiresAt.toISOString().slice(0, 10)}`)
    .join("\n");

  const logLines = logs
    .map((l) => {
      const who = l.user?.fullName ?? l.user?.email ?? "System";
      return `- ${l.createdAt.toISOString().slice(0, 16)} · ${who}: ${l.action}`;
    })
    .join("\n");

  return [
    `Workspace: ${org.name} (/${org.slug})`,
    `Plan: ${subscription?.plan ?? "free"} (${subscription?.status ?? "active"})`,
    `Members (${members.length}):`,
    memberLines || "(none)",
    `Pending invites (${invites.length}):`,
    inviteLines || "(none)",
    "Recent activity:",
    logLines || "(none)",
  ].join("\n");
}
