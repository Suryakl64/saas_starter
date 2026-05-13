"use client";

import { useTransition } from "react";
import { createCheckoutSession, createCustomerPortalSession } from "@/features/billing/actions";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

type Props = {
  organizationId: string;
  pricePro?: string;
  priceEnterprise?: string;
};

export function BillingActions({ organizationId, pricePro, priceEnterprise }: Props) {
  const [pending, startTransition] = useTransition();

  function checkout(priceId: string | undefined, label: string) {
    if (!priceId) {
      toast({
        title: "Stripe price not configured",
        description: `Set STRIPE_PRICE_${label.toUpperCase()} in your environment.`,
        variant: "destructive",
      });
      return;
    }
    startTransition(async () => {
      try {
        const { url } = await createCheckoutSession(organizationId, priceId);
        window.location.href = url;
      } catch (e) {
        toast({
          title: "Checkout failed",
          description: e instanceof Error ? e.message : "Error",
          variant: "destructive",
        });
      }
    });
  }

  function portal() {
    startTransition(async () => {
      try {
        const { url } = await createCustomerPortalSession(organizationId);
        window.location.href = url;
      } catch (e) {
        toast({
          title: "Portal failed",
          description: e instanceof Error ? e.message : "Error",
          variant: "destructive",
        });
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" disabled={pending} onClick={() => checkout(pricePro, "pro")}>
        Upgrade to Pro
      </Button>
      <Button variant="outline" disabled={pending} onClick={() => checkout(priceEnterprise, "enterprise")}>
        Upgrade to Enterprise
      </Button>
      <Button disabled={pending} onClick={portal}>
        Customer portal
      </Button>
    </div>
  );
}
