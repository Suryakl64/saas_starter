"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteOrganizationAction } from "@/features/organizations/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

type Props = { organizationId: string; organizationName: string };

export function DeleteOrgButton({ organizationId, organizationName }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive">Delete workspace</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this workspace?</DialogTitle>
          <DialogDescription>
            This permanently removes the workspace, memberships, invites, and activity. Subscriptions should be
            canceled in Stripe first.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2 py-2">
          <Label htmlFor="confirm">Type the workspace name to confirm</Label>
          <Input
            id="confirm"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={organizationName}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={pending || confirm !== organizationName}
            onClick={() => {
              startTransition(async () => {
                try {
                  await deleteOrganizationAction(organizationId);
                  toast({ title: "Workspace deleted" });
                  router.refresh();
                } catch (e) {
                  toast({
                    title: "Could not delete",
                    description: e instanceof Error ? e.message : "Error",
                    variant: "destructive",
                  });
                }
              });
            }}
          >
            Delete forever
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
