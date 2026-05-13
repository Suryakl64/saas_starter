import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/dashboard/context";
import { roleHasPermission } from "@/lib/rbac";
import { BillingActions } from "@/features/dashboard/billing-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function BillingPage() {
  const ctx = await getDashboardContext();
  if (!ctx.organization || !ctx.role) {
    redirect("/dashboard");
  }

  const canManage = roleHasPermission(ctx.role, "billingManage");
  const pricePro = process.env.STRIPE_PRICE_PRO;
  const priceEnterprise = process.env.STRIPE_PRICE_ENTERPRISE;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
        <p className="text-sm text-muted-foreground">
          Subscription is scoped to this workspace. Free plan includes up to 3 members.
        </p>
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Current plan</CardTitle>
            <CardDescription>Synced via Stripe webhooks.</CardDescription>
          </div>
          <Badge variant="secondary" className="capitalize">
            {ctx.subscription?.plan ?? "free"}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            Status:{" "}
            <span className="font-medium text-foreground">{ctx.subscription?.status ?? "active"}</span>
          </p>
          {ctx.subscription?.currentPeriodEnd ? (
            <p>
              Current period ends{" "}
              {ctx.subscription.currentPeriodEnd.toLocaleString(undefined, {
                dateStyle: "medium",
              })}
            </p>
          ) : null}
          {canManage ? (
            <BillingActions
              organizationId={ctx.organization.id}
              pricePro={pricePro}
              priceEnterprise={priceEnterprise}
            />
          ) : (
            <p>Only workspace owners can manage billing.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
