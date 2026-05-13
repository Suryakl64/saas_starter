import Link from "next/link";
import { ArrowRight, Shield, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/features/dashboard/theme-toggle";

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-200/80 via-background to-background dark:from-zinc-800/40" />
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="text-sm font-semibold tracking-tight">SaaS Starter</span>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">
              Get started
              <ArrowRight className="ml-1" />
            </Link>
          </Button>
        </div>
      </header>
      <main className="relative z-10 mx-auto flex max-w-6xl flex-col gap-16 px-6 pb-24 pt-10 md:flex-row md:items-center md:pt-20">
        <div className="flex-1 space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Next.js 15 · Supabase · Stripe · shadcn/ui
          </p>
          <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-5xl lg:text-6xl">
            Ship a multi-tenant product your team can grow into.
          </h1>
          <p className="max-w-xl text-pretty text-lg text-muted-foreground">
            Organizations, RBAC, invitations, billing, and a polished dashboard — structured like the tools you
            admire, built to fork and extend.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/signup">Start building</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/login">View dashboard</Link>
            </Button>
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-4">
          <div className="rounded-2xl border bg-card/80 p-6 shadow-lg backdrop-blur">
            <div className="mb-4 flex items-center gap-2 text-sm font-medium">
              <Users className="h-4 w-4" />
              Team-ready
            </div>
            <p className="text-sm text-muted-foreground">
              Workspaces with roles, invites, activity logs, and plan-aware member limits.
            </p>
          </div>
          <div className="rounded-2xl border bg-card/80 p-6 shadow-lg backdrop-blur">
            <div className="mb-4 flex items-center gap-2 text-sm font-medium">
              <Shield className="h-4 w-4" />
              Secure by default
            </div>
            <p className="text-sm text-muted-foreground">
              Supabase Auth, RLS policies, validated server actions, and Stripe webhooks on the server.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
