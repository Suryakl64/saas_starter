"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { acceptInviteAction } from "@/features/organizations/actions";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

type Props = { token: string; organizationName: string };

export function AcceptInviteForm({ token, organizationName }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      className="w-full"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          try {
            await acceptInviteAction(token);
            toast({ title: "You have joined the workspace" });
            router.push("/dashboard");
            router.refresh();
          } catch (e) {
            toast({
              title: "Could not accept invite",
              description: e instanceof Error ? e.message : "Error",
              variant: "destructive",
            });
          }
        });
      }}
    >
      {pending ? "Joining…" : `Join ${organizationName}`}
    </Button>
  );
}
