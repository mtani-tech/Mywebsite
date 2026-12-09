-- MTANI TECH interaction and retention schema.
-- Run after supabase/schema.sql.
-- This is privacy-minimizing: no passwords, form contents, IP addresses or fingerprints.

create table if not exists public.interaction_log (
  id bigint generated always as identity primary key,
  action text not null check (action in (
    'page_view','search','save_favorite','add_cart','remove_cart',
    'whatsapp_enquiry','download_view','login_success','logout'
  )),
  path text not null check (char_length(path) <= 500),
  session_id text not null check (char_length(session_id) between 16 and 100),
  actor_id uuid references auth.users(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

alter table public.interaction_log enable row level security;
create index if not exists interaction_log_occurred_at_idx on public.interaction_log (occurred_at desc);
create index if not exists interaction_log_actor_idx on public.interaction_log (actor_id, occurred_at desc);

grant insert on public.interaction_log to anon, authenticated;

drop policy if exists "Limited interaction insert" on public.interaction_log;
create policy "Limited interaction insert" on public.interaction_log
  for insert to anon, authenticated
  with check (
    char_length(session_id) between 16 and 100
    and (actor_id is null or actor_id = (select auth.uid()))
  );

drop policy if exists "Admins can read interactions" on public.interaction_log;
create policy "Admins can read interactions" on public.interaction_log
  for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Delete interaction records older than 90 days. Schedule via Supabase pg_cron
-- or run manually/through the Supabase scheduler.
create or replace function public.delete_old_interactions()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.interaction_log
  where occurred_at < now() - interval '90 days';
$$;

revoke all on function public.delete_old_interactions() from public, anon, authenticated;
