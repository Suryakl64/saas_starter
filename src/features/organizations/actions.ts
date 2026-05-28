"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { MembershipRole } from "@prisma/client";
import { randomBytes } from "crypto";
import { ACTIVE_ORG_COOKIE } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { getSessionUser, ensureDbUser } from "@/lib/auth";
import { createOrgSchema } from "@/lib/validations/organization";
import { inviteMemberSchema } from "@/lib/validations/invite";
import { roleHasPermission } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";
import { PLAN_LIMITS } from "@/lib/plan-limits";
import { sendEmail } from "@/lib/email/resend";
import {
  buildInviteEmailHtml,
  buildInviteEmailText,
} from "@/lib/email/invite-template";
import { notifyOrgMembers, createNotification } from "@/lib/notifications";

export async function setActiveOrganization(organizationId: string) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  const membership = await prisma.membership.findUnique({
    where: {
      userId_organizationId: { userId: user.id, organizationId },
    },
  });
  if (!membership) throw new Error("Not a member of this organization");

  const jar = await cookies();
  jar.set(ACTIVE_ORG_COOKIE, organizationId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/dashboard");
}

export async function createOrganization(formData: FormData) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");
  await ensureDbUser(user);

  const raw = {
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
  };
  const parsed = createOrgSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid input");
  }

  const { name, slug } = parsed.data;

  const org = await prisma.$transaction(async (tx) => {
    const o = await tx.organization.create({
      data: {
        name,
        slug,
        ownerId: user.id,
      },
    });
    await tx.membership.create({
      data: {
        userId: user.id,
        organizationId: o.id,
        role: MembershipRole.owner,
      },
    });
    await tx.subscription.create({
      data: {
        organizationId: o.id,
        plan: "free",
        status: "active",
      },
    });
    await tx.activityLog.create({
      data: {
        organizationId: o.id,
        userId: user.id,
        action: "organization.created",
        metadata: { name: o.name, slug: o.slug },
      },
    });
    return o;
  });

  const jar = await cookies();
  jar.set(ACTIVE_ORG_COOKIE, org.id, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/dashboard");
  return { organizationId: org.id };
}

export async function inviteMemberAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");
  await ensureDbUser(user);

  const organizationId = String(formData.get("organizationId") ?? "");
  const parsed = inviteMemberSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    role: formData.get("role") as "admin" | "member",
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid invite");
  }

  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
    include: { organization: { include: { subscription: true } } },
  });
  if (!membership || !roleHasPermission(membership.role, "inviteCreate")) {
    throw new Error("Forbidden");
  }

  const sub = membership.organization.subscription;
  const plan = sub?.plan ?? "free";
  const memberCount = await prisma.membership.count({ where: { organizationId } });
  const pendingInvites = await prisma.invite.count({
    where: { organizationId, acceptedAt: null, expiresAt: { gt: new Date() } },
  });
  if (memberCount + pendingInvites >= PLAN_LIMITS[plan].maxMembers) {
    throw new Error("Member limit reached for your plan. Upgrade to add more teammates.");
  }

  const token = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);

  const invite = await prisma.invite.create({
    data: {
      email: parsed.data.email.toLowerCase(),
      token,
      organizationId,
      role: parsed.data.role as MembershipRole,
      expiresAt,
    },
  });

  await logActivity(organizationId, user.id, "invite.created", {
    email: invite.email,
    role: invite.role,
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const link = `${appUrl}/invite/${token}`;

  const org = membership.organization;
  const inviter = await prisma.user.findUnique({ where: { id: user.id } });
  const inviterName = inviter?.fullName ?? inviter?.email ?? "A teammate";

  await sendEmail({
    to: parsed.data.email,
    subject: `You're invited to join ${org.name}`,
    html: buildInviteEmailHtml({
      organizationName: org.name,
      inviterName,
      role: invite.role,
      acceptUrl: link,
      expiresAt,
    }),
    text: buildInviteEmailText({
      organizationName: org.name,
      inviterName,
      role: invite.role,
      acceptUrl: link,
      expiresAt,
    }),
  });

  await createNotification({
    userId: user.id,
    organizationId,
    type: "invite.sent",
    title: "Invitation sent",
    body: `Invite sent to ${parsed.data.email}`,
    link: "/dashboard/team",
  });

  revalidatePath("/dashboard/team");
  return { token, link, emailed: !!process.env.RESEND_API_KEY };
}

export async function resendInviteAction(inviteId: string, organizationId: string) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
    include: { organization: true },
  });
  if (!membership || !roleHasPermission(membership.role, "inviteCreate")) {
    throw new Error("Forbidden");
  }

  const invite = await prisma.invite.findFirst({
    where: { id: inviteId, organizationId, acceptedAt: null },
  });
  if (!invite) throw new Error("Invite not found");
  if (invite.expiresAt < new Date()) {
    throw new Error("Invite expired — create a new invite");
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const link = `${appUrl}/invite/${invite.token}`;
  const inviter = await prisma.user.findUnique({ where: { id: user.id } });
  const inviterName = inviter?.fullName ?? inviter?.email ?? "A teammate";

  await sendEmail({
    to: invite.email,
    subject: `Reminder: join ${membership.organization.name}`,
    html: buildInviteEmailHtml({
      organizationName: membership.organization.name,
      inviterName,
      role: invite.role,
      acceptUrl: link,
      expiresAt: invite.expiresAt,
    }),
    text: buildInviteEmailText({
      organizationName: membership.organization.name,
      inviterName,
      role: invite.role,
      acceptUrl: link,
      expiresAt: invite.expiresAt,
    }),
  });

  await logActivity(organizationId, user.id, "invite.resent", { email: invite.email });
  revalidatePath("/dashboard/team");
  return { link };
}

export async function cancelInviteAction(inviteId: string, organizationId: string) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
  });
  if (!membership || !roleHasPermission(membership.role, "inviteCancel")) {
    throw new Error("Forbidden");
  }

  await prisma.invite.deleteMany({
    where: { id: inviteId, organizationId },
  });
  await logActivity(organizationId, user.id, "invite.canceled", { inviteId });
  revalidatePath("/dashboard/team");
}

export async function removeMemberAction(targetUserId: string, organizationId: string) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  if (targetUserId === user.id) {
    throw new Error("You cannot remove yourself");
  }

  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!org) throw new Error("Organization not found");

  const actor = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
  });
  if (!actor || !roleHasPermission(actor.role, "memberRemove")) {
    throw new Error("Forbidden");
  }

  const target = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: targetUserId, organizationId } },
  });
  if (!target) throw new Error("Member not found");
  if (target.role === "owner" || (target.role === "admin" && actor.role !== "owner")) {
    throw new Error("Cannot remove this member");
  }

  await prisma.membership.delete({
    where: { userId_organizationId: { userId: targetUserId, organizationId } },
  });
  await logActivity(organizationId, user.id, "member.removed", { targetUserId });
  revalidatePath("/dashboard/team");
}

export async function updateMemberRoleAction(
  targetUserId: string,
  organizationId: string,
  role: MembershipRole,
) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!org) throw new Error("Organization not found");

  const actor = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
  });
  if (!actor || actor.role !== "owner") {
    throw new Error("Only the owner can change roles");
  }

  if (targetUserId === org.ownerId && role !== "owner") {
    throw new Error("Cannot demote the organization owner");
  }

  if (role === "owner") {
    throw new Error("Transfer ownership from billing settings");
  }

  await prisma.membership.update({
    where: { userId_organizationId: { userId: targetUserId, organizationId } },
    data: { role },
  });
  await logActivity(organizationId, user.id, "member.role_updated", { targetUserId, role });
  revalidatePath("/dashboard/team");
}

export async function acceptInviteAction(token: string) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");
  await ensureDbUser(user);

  const email = user.email?.toLowerCase();
  if (!email) throw new Error("Missing email on account");

  const invite = await prisma.invite.findUnique({
    where: { token },
    include: { organization: true },
  });
  if (!invite || invite.acceptedAt) {
    throw new Error("Invalid or expired invite");
  }
  if (invite.expiresAt < new Date()) {
    throw new Error("Invite expired");
  }
  if (invite.email.toLowerCase() !== email) {
    throw new Error("This invite was sent to a different email address");
  }

  await prisma.$transaction(async (tx) => {
    await tx.membership.upsert({
      where: {
        userId_organizationId: { userId: user.id, organizationId: invite.organizationId },
      },
      create: {
        userId: user.id,
        organizationId: invite.organizationId,
        role: invite.role,
      },
      update: { role: invite.role },
    });
    await tx.invite.update({
      where: { id: invite.id },
      data: { acceptedAt: new Date(), acceptedById: user.id },
    });
    await tx.activityLog.create({
      data: {
        organizationId: invite.organizationId,
        userId: user.id,
        action: "invite.accepted",
        metadata: { email },
      },
    });
  });

  await notifyOrgMembers({
    organizationId: invite.organizationId,
    excludeUserId: user.id,
    type: "member.joined",
    title: "New team member",
    body: `${email} joined the workspace`,
    link: "/dashboard/team",
  });

  const jar = await cookies();
  jar.set(ACTIVE_ORG_COOKIE, invite.organizationId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/dashboard");
}

export async function deleteOrganizationAction(organizationId: string) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!org || org.ownerId !== user.id) {
    throw new Error("Only the owner can delete the workspace");
  }

  await prisma.organization.delete({ where: { id: organizationId } });

  const jar = await cookies();
  jar.delete(ACTIVE_ORG_COOKIE);

  revalidatePath("/dashboard");
}
