import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/dashboard/context";
import { getAnalyticsData } from "@/lib/analytics/insights";
import { AnalyticsDashboard } from "@/features/analytics/analytics-dashboard";

export default async function AnalyticsPage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization) redirect("/dashboard");

  const data = await getAnalyticsData(ctx.organization.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Productivity trends, engagement metrics, and AI-generated recommendations.
        </p>
      </div>
      <AnalyticsDashboard {...data} />
    </div>
  );
}
