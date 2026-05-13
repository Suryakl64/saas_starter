"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { MembershipRole } from "@prisma/client";
import { MoreHorizontal } from "lucide-react";
import { removeMemberAction, updateMemberRoleAction } from "@/features/organizations/actions";
import { roleHasPermission } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/hooks/use-toast";

type Props = {
  organizationId: string;
  ownerId: string;
  actorRole: MembershipRole;
  member: {
    userId: string;
    email: string;
    fullName: string | null;
    role: MembershipRole;
  };
};

export function MemberActions({ organizationId, ownerId, actorRole, member }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isOwnerRow = member.userId === ownerId;

  if (actorRole === "member") return null;
  if (isOwnerRow) return null;

  const showRoleControls = actorRole === "owner";
  const showRemove = roleHasPermission(actorRole, "memberRemove");

  if (!showRoleControls && !showRemove) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" disabled={pending}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {showRoleControls ? (
          <>
            <DropdownMenuItem
              onClick={() => {
                startTransition(async () => {
                  try {
                    await updateMemberRoleAction(member.userId, organizationId, "admin");
                    toast({ title: "Role updated" });
                    router.refresh();
                  } catch (e) {
                    toast({
                      title: "Update failed",
                      description: e instanceof Error ? e.message : "Error",
                      variant: "destructive",
                    });
                  }
                });
              }}
            >
              Make admin
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                startTransition(async () => {
                  try {
                    await updateMemberRoleAction(member.userId, organizationId, "member");
                    toast({ title: "Role updated" });
                    router.refresh();
                  } catch (e) {
                    toast({
                      title: "Update failed",
                      description: e instanceof Error ? e.message : "Error",
                      variant: "destructive",
                    });
                  }
                });
              }}
            >
              Make member
            </DropdownMenuItem>
          </>
        ) : null}
        {showRemove ? (
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => {
              startTransition(async () => {
                try {
                  await removeMemberAction(member.userId, organizationId);
                  toast({ title: "Member removed" });
                  router.refresh();
                } catch (e) {
                  toast({
                    title: "Remove failed",
                    description: e instanceof Error ? e.message : "Error",
                    variant: "destructive",
                  });
                }
              });
            }}
          >
            Remove from workspace
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
