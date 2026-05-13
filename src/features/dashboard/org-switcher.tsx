"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { DashboardNavProps } from "@/lib/dashboard/context";
import { setActiveOrganization } from "@/features/organizations/actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type Props = {
  nav: DashboardNavProps;
};

export function OrgSwitcher({ nav }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const current = nav.organization;

  if (!current) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-between gap-2 px-2 font-normal"
          disabled={pending}
        >
          <span className="truncate text-left">
            <span className="block text-xs text-muted-foreground">Workspace</span>
            <span className="block font-medium">{current.name}</span>
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="start">
        <DropdownMenuLabel>Switch workspace</DropdownMenuLabel>
        {nav.orgs.map((o) => (
          <DropdownMenuItem
            key={o.id}
            className="gap-2"
            onClick={() => {
              startTransition(async () => {
                await setActiveOrganization(o.id);
                router.refresh();
              });
            }}
          >
            <Check className={cn("h-4 w-4", o.id === current.id ? "opacity-100" : "opacity-0")} />
            <div className="flex flex-col">
              <span>{o.name}</span>
              <span className="text-xs text-muted-foreground">/{o.slug}</span>
            </div>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/dashboard/onboarding")}>
          <Plus className="h-4 w-4" />
          Create workspace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
