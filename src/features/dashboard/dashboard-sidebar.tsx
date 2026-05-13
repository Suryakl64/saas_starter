"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, LayoutDashboard, Menu, Settings, Users } from "lucide-react";
import type { DashboardNavProps } from "@/lib/dashboard/context";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { OrgSwitcher } from "@/features/dashboard/org-switcher";
import { UserMenu } from "@/features/dashboard/user-menu";
import { DashboardCommand } from "@/features/dashboard/dashboard-command";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/team", label: "Team", icon: Users },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="grid gap-1">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
        return (
          <Link key={href} href={href} onClick={onNavigate}>
            <span
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-secondary text-secondary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardSidebar({ nav }: { nav: DashboardNavProps }) {
  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r bg-card/30 md:flex md:flex-col">
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <span className="text-sm font-semibold">SaaS Starter</span>
        </div>
        <div className="flex flex-1 flex-col gap-4 p-4">
          <OrgSwitcher nav={nav} />
          <DashboardCommand />
          <NavLinks />
        </div>
        <Separator />
        <div className="flex items-center justify-between p-4">
          <div className="text-xs text-muted-foreground">
            {nav.plan ? (
              <span className="capitalize">
                {nav.plan} · {nav.subscriptionStatus ?? "—"}
              </span>
            ) : (
              <span>No plan</span>
            )}
          </div>
          <UserMenu nav={nav} />
        </div>
      </aside>
      <div className="flex border-b bg-background p-3 md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="mr-2">
              <Menu className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72">
            <div className="mt-8 flex flex-col gap-4">
              <OrgSwitcher nav={nav} />
              <NavLinks onNavigate={() => {}} />
            </div>
          </SheetContent>
        </Sheet>
        <div className="flex flex-1 items-center justify-between gap-2">
          <DashboardCommand />
          <UserMenu nav={nav} />
        </div>
      </div>
    </>
  );
}
