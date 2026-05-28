-- Run in Supabase SQL Editor after `npm run db:push`
-- Enables Realtime for live activity + notifications

alter publication supabase_realtime add table activity_logs;
alter publication supabase_realtime add table notifications;

-- Storage buckets (create in Dashboard → Storage if SQL fails)
insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('documents', 'documents', false),
  ('workspace-assets', 'workspace-assets', false)
on conflict (id) do nothing;
