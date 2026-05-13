import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { SubscriptionStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

function mapSubscriptionStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
  switch (status) {
    case "trialing":
      return "trialing";
    case "past_due":
      return "past_due";
    case "canceled":
    case "unpaid":
      return "canceled";
    case "incomplete":
      return "incomplete";
    case "incomplete_expired":
      return "incomplete_expired";
    case "paused":
      return "past_due";
    default:
      return "active";
  }
}

function mapPlan(priceId: string | undefined): "free" | "pro" | "enterprise" {
  const pro = process.env.STRIPE_PRICE_PRO;
  const ent = process.env.STRIPE_PRICE_ENTERPRISE;
  if (priceId && ent && priceId === ent) return "enterprise";
  if (priceId && pro && priceId === pro) return "pro";
  return "pro";
}

export async function POST(req: Request) {
  const stripe = getStripe();
  const whSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !whSecret) {
    return NextResponse.json({ error: "Stripe webhook not configured" }, { status: 501 });
  }

  const body = await req.text();
  const signature = (await headers()).get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, whSecret);
  } catch (err) {
    console.error("Stripe webhook signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const organizationId = session.metadata?.organizationId;
        const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
        const subId =
          typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
        if (organizationId && customerId) {
          await prisma.subscription.upsert({
            where: { organizationId },
            create: {
              organizationId,
              stripeCustomerId: customerId,
              stripeSubscriptionId: subId ?? null,
              plan: "pro",
              status: "active",
            },
            update: {
              stripeCustomerId: customerId,
              stripeSubscriptionId: subId ?? undefined,
              plan: "pro",
              status: "active",
            },
          });
        }
        break;
      }
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const organizationId = sub.metadata?.organizationId;
        const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        const priceId = sub.items.data[0]?.price?.id;
        const plan = mapPlan(priceId);
        const status = mapSubscriptionStatus(sub.status);

        const existing = await prisma.subscription.findFirst({
          where: organizationId ? { organizationId } : { stripeCustomerId: customerId },
        });
        if (existing) {
          await prisma.subscription.update({
            where: { id: existing.id },
            data: {
              stripeSubscriptionId: sub.id,
              plan,
              status,
              currentPeriodEnd: sub.current_period_end
                ? new Date(sub.current_period_end * 1000)
                : null,
            },
          });
        }
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        const existing = await prisma.subscription.findFirst({
          where: { stripeCustomerId: customerId },
        });
        if (existing) {
          await prisma.subscription.update({
            where: { id: existing.id },
            data: {
              plan: "free",
              status: "canceled",
              stripeSubscriptionId: null,
              currentPeriodEnd: null,
            },
          });
        }
        break;
      }
      default:
        break;
    }
  } catch (e) {
    console.error("Webhook handler error", e);
    return NextResponse.json({ error: "Handler error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
