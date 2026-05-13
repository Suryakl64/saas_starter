"use server";

import { revalidatePath } from "next/cache";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/db";
import { getSessionUser, ensureDbUser } from "@/lib/auth";
import { roleHasPermission } from "@/lib/rbac";

async function requireBillingActor(organizationId: string) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");
  await ensureDbUser(user);

  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
  });
  if (!membership || !roleHasPermission(membership.role, "billingManage")) {
    throw new Error("Forbidden");
  }
  return { user, membership };
}

export async function createCheckoutSession(organizationId: string, priceId: string) {
  await requireBillingActor(organizationId);
  const stripe = getStripe();
  if (!stripe) {
    throw new Error("Stripe is not configured (missing STRIPE_SECRET_KEY)");
  }

  let sub = await prisma.subscription.findUnique({ where: { organizationId } });
  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!org) throw new Error("Organization not found");

  let customerId = sub?.stripeCustomerId;
  if (!customerId) {
    const user = await getSessionUser();
    const customer = await stripe.customers.create({
      email: user?.email ?? undefined,
      metadata: { organizationId },
    });
    customerId = customer.id;
    sub = await prisma.subscription.upsert({
      where: { organizationId },
      create: {
        organizationId,
        stripeCustomerId: customerId,
        plan: "free",
        status: "active",
      },
      update: { stripeCustomerId: customerId },
    });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/dashboard/billing?checkout=success`,
    cancel_url: `${appUrl}/dashboard/billing?checkout=cancel`,
    metadata: { organizationId },
    subscription_data: {
      metadata: { organizationId },
    },
  });

  if (!session.url) throw new Error("No checkout URL");
  return { url: session.url };
}

export async function createCustomerPortalSession(organizationId: string) {
  await requireBillingActor(organizationId);
  const stripe = getStripe();
  if (!stripe) {
    throw new Error("Stripe is not configured");
  }

  const sub = await prisma.subscription.findUnique({ where: { organizationId } });
  if (!sub?.stripeCustomerId) {
    throw new Error("No billing customer yet");
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripeCustomerId,
    return_url: `${appUrl}/dashboard/billing`,
  });
  return { url: session.url };
}

export async function revalidateBilling() {
  revalidatePath("/dashboard/billing");
}
