import { getDashboardContext, toNavProps } from "@/lib/dashboard/context";
import { DashboardShell } from "@/features/dashboard/dashboard-shell";
import { CreateWorkspaceForm } from "@/features/dashboard/create-workspace-form";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getDashboardContext();
  const nav = toNavProps(ctx);

  if (!ctx.organization) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20 p-6">
        <CreateWorkspaceForm />
      </div>
    );
  }

  return (
    <DashboardShell nav={nav}>
      <div className="p-6 md:p-10">{children}</div>
    </DashboardShell>
  );
}
