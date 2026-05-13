-- Row Level Security for Supabase.
-- Run this in Supabase SQL Editor after Prisma migrations, or merge into your workflow.
-- Application server uses DATABASE_URL with service role or direct connection;
-- for client-side Supabase JS with anon key, enable RLS and policies below.

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

-- Helper: current user id from JWT (Supabase)
-- Policies assume requests use authenticated Supabase client (not Prisma from browser).

CREATE POLICY "users_select_self" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "users_update_self" ON public.users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "users_insert_self" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "orgs_select_member" ON public.organizations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.memberships m
      WHERE m.organization_id = organizations.id AND m.user_id = auth.uid()
    )
  );

CREATE POLICY "memberships_select_member" ON public.memberships
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.memberships m
      WHERE m.organization_id = memberships.organization_id AND m.user_id = auth.uid()
    )
  );

CREATE POLICY "invites_select_org_admin" ON public.invites
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.memberships m
      WHERE m.organization_id = invites.organization_id
        AND m.user_id = auth.uid()
        AND m.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "subscriptions_select_member" ON public.subscriptions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.memberships m
      WHERE m.organization_id = subscriptions.organization_id AND m.user_id = auth.uid()
    )
  );

CREATE POLICY "activity_select_member" ON public.activity_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.memberships m
      WHERE m.organization_id = activity_logs.organization_id AND m.user_id = auth.uid()
    )
  );

CREATE POLICY "api_keys_owner" ON public.api_keys
  FOR ALL USING (user_id = auth.uid());

-- Note: Inserts/updates/deletes on orgs, memberships, invites are typically done via
-- Next.js server (Prisma + service role). If you expose PostgREST, add tighter policies
-- per operation or use SECURITY DEFINER functions.
