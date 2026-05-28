import { cookies } from "next/headers";
import type { MembershipRole } from "@prisma/client";
import { ACTIVE_ORG_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";

export type ActiveOrgContext = {
  organizationId: string;
  role: MembershipRole;
};

/**
 * Resolves the active workspace for a user — same logic as getDashboardContext.
 * Falls back to the first membership when the cookie is missing or stale.
 */
export async function resolveActiveOrganization(userId: string): Promise<ActiveOrgContext> {
  const jar = await cookies();
  const cookieOrgId = jar.get(ACTIVE_ORG_COOKIE)?.value ?? null;

  const memberships = await prisma.membership.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });

  if (memberships.length === 0) {
    throw new Error("No workspace membership");
  }

  const selected =
    memberships.find((m) => m.organizationId === cookieOrgId) ?? memberships[0]!;

  if (!cookieOrgId || cookieOrgId !== selected.organizationId) {
    jar.set(ACTIVE_ORG_COOKIE, selected.organizationId, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return {
    organizationId: selected.organizationId,
    role: selected.role,
  };
}
