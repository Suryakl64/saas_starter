import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { MembershipRole, Organization, Subscription } from "@prisma/client";
import { ACTIVE_ORG_COOKIE, ROUTES } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { ensureDbUser, getSessionUser } from "@/lib/auth";

export type DashboardContext = {
  userId: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  organization: Organization | null;
  role: MembershipRole | null;
  subscription: Subscription | null;
  memberships: Array<{
    organization: Organization;
    role: MembershipRole;
  }>;
};

/** Serializable subset for client navigation / switcher. */
export type DashboardNavProps = {
  user: {
    id: string;
    email: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
  organization: { id: string; name: string; slug: string } | null;
  role: MembershipRole | null;
  orgs: Array<{ id: string; name: string; slug: string; role: MembershipRole }>;
  plan: string | null;
  subscriptionStatus: string | null;
};

export function toNavProps(ctx: DashboardContext): DashboardNavProps {
  return {
    user: {
      id: ctx.userId,
      email: ctx.email,
      fullName: ctx.fullName,
      avatarUrl: ctx.avatarUrl,
    },
    organization: ctx.organization
      ? { id: ctx.organization.id, name: ctx.organization.name, slug: ctx.organization.slug }
      : null,
    role: ctx.role,
    orgs: ctx.memberships.map((m) => ({
      id: m.organization.id,
      name: m.organization.name,
      slug: m.organization.slug,
      role: m.role,
    })),
    plan: ctx.subscription?.plan ?? null,
    subscriptionStatus: ctx.subscription?.status ?? null,
  };
}

export async function getDashboardContext(): Promise<DashboardContext> {
  const authUser = await getSessionUser();
  if (!authUser) {
    redirect(ROUTES.login);
  }

  await ensureDbUser(authUser);

  const cookieStore = await cookies();
  const activeOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value ?? null;

  const memberships = await prisma.membership.findMany({
    where: { userId: authUser.id },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });

  const base = {
    userId: authUser.id,
    email: authUser.email ?? "",
    fullName:
      (authUser.user_metadata?.full_name as string | undefined) ??
      (authUser.user_metadata?.name as string | undefined) ??
      null,
    avatarUrl: (authUser.user_metadata?.avatar_url as string | undefined) ?? null,
    memberships: memberships.map((m) => ({
      organization: m.organization,
      role: m.role,
    })),
  };

  if (memberships.length === 0) {
    return {
      ...base,
      organization: null,
      role: null,
      subscription: null,
    };
  }

  const selected = memberships.find((m) => m.organizationId === activeOrgId) ?? memberships[0];

  const subscription = await prisma.subscription.findUnique({
    where: { organizationId: selected.organizationId },
  });

  return {
    ...base,
    organization: selected.organization,
    role: selected.role,
    subscription,
  };
}
