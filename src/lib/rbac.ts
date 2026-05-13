import type { MembershipRole } from "@prisma/client";

export const PERMISSIONS = {
  orgDelete: ["owner"],
  billingManage: ["owner"],
  ownershipTransfer: ["owner"],
  membersManage: ["owner", "admin"],
  workspaceSettings: ["owner", "admin"],
  inviteCreate: ["owner", "admin"],
  inviteCancel: ["owner", "admin"],
  memberRemove: ["owner", "admin"],
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;

export function roleHasPermission(role: MembershipRole, permission: PermissionKey): boolean {
  const allowed = PERMISSIONS[permission] as readonly MembershipRole[];
  return allowed.includes(role);
}

export function assertPermission(role: MembershipRole, permission: PermissionKey): void {
  if (!roleHasPermission(role, permission)) {
    throw new Error(`Forbidden: requires ${permission}`);
  }
}

/** Order used for comparing role rank (higher = more power). */
const ROLE_RANK: Record<MembershipRole, number> = {
  owner: 3,
  admin: 2,
  member: 1,
};

export function isAtLeast(role: MembershipRole, minimum: MembershipRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[minimum];
}
