import type { User as SupabaseUser } from "@supabase/supabase-js";
import { prisma } from "@/lib/db";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function getSession() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return { supabase, session };
}

/** Validates the session with Supabase Auth (use in API routes and server actions). */
export async function getSessionUser(): Promise<SupabaseUser | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
}

/**
 * Ensures a row exists in public.users for the Supabase auth user (id + email metadata).
 */
export async function ensureDbUser(authUser: SupabaseUser) {
  const email = authUser.email ?? "";
  const fullName =
    (authUser.user_metadata?.full_name as string | undefined) ??
    (authUser.user_metadata?.name as string | undefined) ??
    null;
  const avatarUrl = (authUser.user_metadata?.avatar_url as string | undefined) ?? null;

  await prisma.user.upsert({
    where: { id: authUser.id },
    create: {
      id: authUser.id,
      email: email || `user-${authUser.id}@placeholder.local`,
      fullName,
      avatarUrl,
    },
    update: {
      email: email || undefined,
      fullName: fullName ?? undefined,
      avatarUrl: avatarUrl ?? undefined,
    },
  });
}
