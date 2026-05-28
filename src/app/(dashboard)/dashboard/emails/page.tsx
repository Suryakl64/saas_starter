import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/dashboard/context";
import { isAiConfigured } from "@/lib/ai/gemini";
import { EmailGenerator } from "@/features/ai/email-generator";

export default async function EmailsPage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">AI Email Generator</h1>
        <p className="text-sm text-muted-foreground">
          Generate onboarding, invite, sprint, and announcement emails with tone control.
        </p>
      </div>
      <EmailGenerator aiConfigured={isAiConfigured()} />
    </div>
  );
}
