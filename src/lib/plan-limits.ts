/** Subscription limits — keep free of `stripe` import so server actions bundle cleanly. */
export const PLAN_LIMITS = {
  free: { maxMembers: 3 },
  pro: { maxMembers: Number.POSITIVE_INFINITY },
  enterprise: { maxMembers: Number.POSITIVE_INFINITY },
} as const;
