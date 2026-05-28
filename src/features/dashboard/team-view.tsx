"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { MembershipRole } from "@prisma/client";
import { UserPlus, Search, Mail, Shield, Crown, User } from "lucide-react";
import { inviteMemberAction } from "@/features/organizations/actions";
import { roleHasPermission } from "@/lib/rbac";
import { getInitials } from "@/lib/utils/initials";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MemberActions } from "@/features/dashboard/member-actions";
import { InviteRowActions } from "@/features/dashboard/invite-row-actions";
import { toast } from "@/hooks/use-toast";

export type TeamMemberRow = {
  userId: string;
  email: string;
  fullName: string | null;
  role: MembershipRole;
  joinedAt: string;
};

export type TeamInviteRow = {
  id: string;
  email: string;
  role: MembershipRole;
  createdAt: string;
};

type TeamViewProps = {
  organizationId: string;
  ownerId: string;
  actorRole: MembershipRole;
  plan: string;
  memberCount: number;
  maxMembers: number;
  canInviteMore: boolean;
  members: TeamMemberRow[];
  invites: TeamInviteRow[];
};

const roleConfig: Record<
  string,
  { label: string; icon: React.ElementType; className: string }
> = {
  owner: {
    label: "Owner",
    icon: Crown,
    className: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  },
  admin: {
    label: "Admin",
    icon: Shield,
    className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  member: {
    label: "Member",
    icon: User,
    className: "bg-muted text-muted-foreground",
  },
};

function RoleBadge({ role }: { role: string }) {
  const cfg = roleConfig[role] ?? roleConfig.member;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${cfg.className}`}
    >
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

function formatJoined(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatSentAgo(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function planSeatLabel(plan: string, maxMembers: number) {
  if (maxMembers === Number.POSITIVE_INFINITY) {
    return `${plan} plan (unlimited seats)`;
  }
  return `${plan} plan (up to ${maxMembers} members)`;
}

export function TeamView({
  organizationId,
  ownerId,
  actorRole,
  plan,
  memberCount,
  maxMembers,
  canInviteMore,
  members,
  invites,
}: TeamViewProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = React.useState("");
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<"admin" | "member">("member");

  const canInvite = roleHasPermission(actorRole, "inviteCreate") && canInviteMore;

  const filtered = members.filter((m) => {
    const name = m.fullName ?? "";
    const q = search.toLowerCase();
    return name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
  });

  function sendInvite() {
    const fd = new FormData();
    fd.set("organizationId", organizationId);
    fd.set("email", inviteEmail.trim());
    fd.set("role", inviteRole);
    startTransition(async () => {
      try {
        const result = await inviteMemberAction(fd);
        toast({
          title: "Invitation created",
          description: result.link ? `Share link: ${result.link}` : "Invite sent.",
        });
        setInviteOpen(false);
        setInviteEmail("");
        setInviteRole("member");
        router.refresh();
      } catch (err) {
        toast({
          title: "Invite failed",
          description: err instanceof Error ? err.message : "Unknown error",
          variant: "destructive",
        });
      }
    });
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Team</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {memberCount} member{memberCount === 1 ? "" : "s"} · {planSeatLabel(plan, maxMembers)}
          </p>
        </div>
        {canInvite ? (
          <Button className="gap-2 rounded-xl" onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Invite member
          </Button>
        ) : null}
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search members..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 rounded-lg pl-9 text-sm"
        />
      </div>

      <div className="mb-6 overflow-hidden rounded-xl border border-border/60 bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/60 bg-muted/30">
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                Member
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                Role
              </th>
              <th className="hidden px-4 py-3 text-left text-xs font-medium text-muted-foreground md:table-cell">
                Joined
              </th>
              <th className="w-10 px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No members match your search.
                </td>
              </tr>
            ) : (
              filtered.map((m, i) => {
                const displayName = m.fullName ?? m.email.split("@")[0];
                const initials = getInitials(m.fullName ?? m.email, m.email);
                return (
                  <tr
                    key={m.userId}
                    className={`group transition-colors hover:bg-muted/30 ${i < filtered.length - 1 ? "border-b border-border/40" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium">{displayName}</p>
                          <p className="text-xs text-muted-foreground">{m.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <RoleBadge role={m.role} />
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                      {formatJoined(m.joinedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <MemberActions
                        organizationId={organizationId}
                        ownerId={ownerId}
                        actorRole={actorRole}
                        member={{
                          userId: m.userId,
                          email: m.email,
                          fullName: m.fullName,
                          role: m.role,
                        }}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {invites.length > 0 ? (
        <div>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">
            Pending invitations ({invites.length})
          </h2>
          <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
            {invites.map((inv, i) => (
              <div
                key={inv.id}
                className={`flex items-center gap-3 px-4 py-3 ${i < invites.length - 1 ? "border-b border-border/40" : ""}`}
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{inv.email}</p>
                  <p className="text-xs text-muted-foreground">Sent {formatSentAgo(inv.createdAt)}</p>
                </div>
                <RoleBadge role={inv.role} />
                <InviteRowActions
                  inviteId={inv.id}
                  organizationId={organizationId}
                  actorRole={actorRole}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite team member</DialogTitle>
            <DialogDescription>
              Send an invitation link via email. They&apos;ll join as the selected role.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Email address</label>
              <Input
                placeholder="colleague@company.com"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="rounded-lg"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Role</label>
              <Select
                value={inviteRole}
                onValueChange={(v) => setInviteRole(v as "admin" | "member")}
              >
                <SelectTrigger className="rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin — can manage members & settings</SelectItem>
                  <SelectItem value="member">Member — standard access</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                variant="outline"
                className="rounded-lg"
                onClick={() => setInviteOpen(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button
                className="gap-2 rounded-lg"
                disabled={pending || !inviteEmail.trim()}
                onClick={sendInvite}
              >
                <UserPlus className="h-4 w-4" />
                {pending ? "Sending…" : "Send invite"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
