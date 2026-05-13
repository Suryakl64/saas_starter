import { getDashboardContext, toNavProps } from "@/lib/dashboard/context";
import { DashboardSidebar } from "@/features/dashboard/dashboard-sidebar";
import { CreateWorkspaceForm } from "@/features/dashboard/create-workspace-form";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getDashboardContext();
  const nav = toNavProps(ctx);

  return (
    <div className="flex min-h-screen bg-background">
      {ctx.organization ? <DashboardSidebar nav={nav} /> : null}
      <main className="flex flex-1 flex-col">
        {ctx.organization ? (
          <div className="flex-1 overflow-y-auto p-6 md:p-10">{children}</div>
        ) : (
          <div className="flex flex-1 items-center justify-center bg-muted/20 p-6">
            <CreateWorkspaceForm />
          </div>
        )}
      </main>
    </div>
  );
}
