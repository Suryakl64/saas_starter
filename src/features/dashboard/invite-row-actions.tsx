"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { MembershipRole } from "@prisma/client";
import { cancelInviteAction, resendInviteAction } from "@/features/organizations/actions";
import { roleHasPermission } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

type Props = {
  inviteId: string;
  organizationId: string;
  actorRole: MembershipRole;
};

export function InviteRowActions({ inviteId, organizationId, actorRole }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  if (!roleHasPermission(actorRole, "inviteCancel")) return null;

  return (
    <div className="flex justify-end gap-1">
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            try {
              await resendInviteAction(inviteId, organizationId);
              toast({ title: "Invite resent", description: "Email sent if Resend is configured." });
            } catch (e) {
              toast({
                title: "Resend failed",
                description: e instanceof Error ? e.message : "Error",
                variant: "destructive",
              });
            }
          });
        }}
      >
        Resend
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            try {
              await cancelInviteAction(inviteId, organizationId);
              toast({ title: "Invite canceled" });
              router.refresh();
            } catch (e) {
              toast({
                title: "Could not cancel",
                description: e instanceof Error ? e.message : "Error",
                variant: "destructive",
              });
            }
          });
        }}
      >
        Cancel
      </Button>
    </div>
  );
}
