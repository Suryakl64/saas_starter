"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  Key,
  LayoutDashboard,
  Mail,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  Users,
  ChevronsUpDown,
} from "lucide-react";
import { NotificationCenter } from "@/features/dashboard/notification-center";
import type { DashboardNavProps } from "@/lib/dashboard/context";
import { setActiveOrganization } from "@/features/organizations/actions";
import { getInitials } from "@/lib/utils/initials";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/features/dashboard/theme-toggle";
import { CommandPalette } from "@/features/dashboard/command-palette";
import { SidebarUserNav } from "@/features/dashboard/user-menu";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/dashboard/assistant", icon: Sparkles, label: "AI Assistant" },
  { href: "/dashboard/analytics", icon: BarChart3, label: "Analytics" },
  { href: "/dashboard/documents", icon: FileText, label: "Documents" },
  { href: "/dashboard/team", icon: Users, label: "Team" },
  { href: "/dashboard/activity", icon: Activity, label: "Activity" },
  { href: "/dashboard/emails", icon: Mail, label: "Emails" },
  { href: "/dashboard/billing", icon: CreditCard, label: "Billing" },
  { href: "/dashboard/api-keys", icon: Key, label: "API Keys" },
  { href: "/dashboard/settings", icon: Settings, label: "Settings" },
];

type DashboardShellProps = {
  nav: DashboardNavProps;
  children: React.ReactNode;
};

function NavList({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-0.5">
      {navItems.map(({ href, icon: Icon, label }) => {
        const isActive =
          href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              className={cn(
                "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-all",
                isActive
                  ? "bg-muted font-medium text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
              title={collapsed ? label : undefined}
            >
              <Icon className={cn("h-4 w-4 shrink-0", isActive && "text-foreground")} />
              {!collapsed && <span>{label}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function OrgSwitcherBlock({
  nav,
  collapsed,
}: {
  nav: DashboardNavProps;
  collapsed: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const current = nav.organization;

  if (!current) return null;

  const orgMenu = (
    <DropdownMenuContent align="start" className="w-52">
      <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
        Organizations
      </DropdownMenuLabel>
      {nav.orgs.map((org) => (
        <DropdownMenuItem
          key={org.id}
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              await setActiveOrganization(org.id);
              router.refresh();
            });
          }}
          className="gap-2"
        >
          <div className="flex h-5 w-5 items-center justify-center rounded bg-muted text-[10px] font-semibold">
            {getInitials(org.name)}
          </div>
          <span className="flex-1 text-sm">{org.name}</span>
          {current.id === org.id && <Check className="h-3.5 w-3.5 text-muted-foreground" />}
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem asChild className="gap-2 text-muted-foreground">
        <Link href="/dashboard/onboarding">
          <Plus className="h-4 w-4" />
          <span className="text-sm">Create organization</span>
        </Link>
      </DropdownMenuItem>
    </DropdownMenuContent>
  );

  if (collapsed) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground"
            title={current.name}
          >
            <Sparkles className="h-4 w-4 text-background" />
          </button>
        </DropdownMenuTrigger>
        {orgMenu}
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-9 w-full justify-between gap-2 rounded-lg px-2 font-medium hover:bg-muted"
          disabled={pending}
        >
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-foreground text-[10px] font-semibold text-background">
              {getInitials(current.name)}
            </div>
            <span className="truncate text-sm">{current.name}</span>
          </div>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      {orgMenu}
    </DropdownMenu>
  );
}

export function DashboardShell({ nav, children }: DashboardShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  const [cmdOpen, setCmdOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const planLabel = nav.plan ? (
    <span className="capitalize">
      {nav.plan}
      {nav.subscriptionStatus ? ` · ${nav.subscriptionStatus}` : ""}
    </span>
  ) : (
    <span>Free</span>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside
        className={cn(
          "relative hidden h-full shrink-0 flex-col border-r border-border/60 bg-card transition-all duration-300 md:flex",
          collapsed ? "w-[60px]" : "w-[220px]",
        )}
      >
        <div className="flex h-14 items-center border-b border-border/60 px-3">
          <OrgSwitcherBlock nav={nav} collapsed={collapsed} />
        </div>
        <nav className="flex-1 overflow-y-auto p-2">
          <NavList pathname={pathname} collapsed={collapsed} />
        </nav>
        <div className="border-t border-border/60 p-2">
          {!collapsed && (
            <>
              <p className="mb-2 px-2 text-[10px] text-muted-foreground">{planLabel}</p>
              <SidebarUserNav nav={nav} />
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="absolute -right-3 top-[52px] flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background shadow-sm hover:bg-muted"
        >
          {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border/60 bg-card/50 px-4 backdrop-blur">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="h-8 w-8 shrink-0 md:hidden">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <div className="flex h-14 items-center border-b px-3">
                  <span className="text-sm font-semibold">SaaS Starter</span>
                </div>
                <div className="space-y-4 p-3">
                  <OrgSwitcherBlock nav={nav} collapsed={false} />
                  <NavList pathname={pathname} collapsed={false} onNavigate={() => setMobileOpen(false)} />
                  <SidebarUserNav nav={nav} />
                </div>
              </SheetContent>
            </Sheet>
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-full max-w-xs justify-start gap-2 rounded-lg text-muted-foreground sm:max-w-md"
              onClick={() => setCmdOpen(true)}
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden flex-1 truncate text-left text-xs sm:inline">Search or jump to...</span>
              <kbd className="pointer-events-none ml-auto hidden rounded border border-border bg-muted px-1 font-mono text-[10px] sm:inline-block">
                ⌘K
              </kbd>
            </Button>
          </div>
          <div className="flex items-center gap-1">
            <div className="md:hidden">
              <SidebarUserNav nav={nav} variant="icon" />
            </div>
            {nav.organization && (
              <div className="hidden md:block">
                <NotificationCenter organizationId={nav.organization.id} />
              </div>
            )}
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  );
}
