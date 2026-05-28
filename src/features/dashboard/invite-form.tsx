"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { inviteMemberAction } from "@/features/organizations/actions";
import { roleHasPermission } from "@/lib/rbac";
import type { MembershipRole } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";

type Props = {
  organizationId: string;
  actorRole: MembershipRole;
};

export function InviteForm({ organizationId, actorRole }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [role, setRole] = useState<"admin" | "member">("member");
  const canInvite = roleHasPermission(actorRole, "inviteCreate");

  if (!canInvite) return null;

  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("organizationId", organizationId);
        fd.set("role", role);
        startTransition(async () => {
          try {
            const result = await inviteMemberAction(fd);
            toast({
              title: "Invitation created",
              description:
                result.emailed
                  ? `Email sent to ${String(fd.get("email"))}`
                  : result.link
                    ? `Share link: ${result.link} (add RESEND_API_KEY to send email)`
                    : "Invite created.",
            });
            router.refresh();
            (e.target as HTMLFormElement).reset();
          } catch (err) {
            toast({
              title: "Invite failed",
              description: err instanceof Error ? err.message : "Unknown error",
              variant: "destructive",
            });
          }
        });
      }}
    >
      <div className="grid flex-1 gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required placeholder="teammate@company.com" />
      </div>
      <div className="grid w-full gap-2 sm:w-40">
        <Label>Role</Label>
        <Select value={role} onValueChange={(v) => setRole(v as "admin" | "member")}>
          <SelectTrigger>
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="member">Member</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Inviting…" : "Invite"}
      </Button>
    </form>
  );
}
