import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/dashboard/context";
import { CreateWorkspaceForm } from "@/features/dashboard/create-workspace-form";

export default async function OnboardingPage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Create another workspace</h1>
        <p className="text-sm text-muted-foreground">
          Spin up a new workspace under the same account. Billing is isolated per workspace.
        </p>
      </div>
      <CreateWorkspaceForm />
    </div>
  );
}
