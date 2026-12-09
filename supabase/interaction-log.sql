-- Privacy-minimized interaction records for MTANI TECH.
-- Run in Supabase SQL Editor after configuring the project. This records page
-- paths, selected events and timestamps only; do not add passwords or form data.
create table if not exists public.interaction_log (
  id bigint generated always as identity primary key,
  action text not null check (action in (
    'page_view','search','save_favorite','add_cart','remove_cart',
    'whatsapp_enquiry','download_view','login_success','logout'
  )),
  path text not null check (char_length(path) between 1 and 500),
  session_id text not null check (char_length(session_id) between 16 and 100),
  actor_id uuid references auth.users(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

alter table public.interaction_log enable row level security;
create index if not exists interaction_log_occurred_at_idx
  on public.interaction_log (occurred_at desc);
create index if not exists interaction_log_actor_idx
  on public.interaction_log (actor_id, occurred_at desc);

grant insert on public.interaction_log to anon, authenticated;

drop policy if exists "Limited interaction insert" on public.interaction_log;
create policy "Limited interaction insert" on public.interaction_log
  for insert to anon, authenticated
  with check (
    char_length(session_id) between 16 and 100
    and char_length(path) between 1 and 500
    and (actor_id is null or actor_id = (select auth.uid()))
  );

drop policy if exists "Admins can read interactions" on public.interaction_log;
create policy "Admins can read interactions" on public.interaction_log
  for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Call from a trusted scheduled job (not a browser) to enforce the 90-day limit.
create or replace function public.delete_old_interactions()
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  delete from public.interaction_log
  where occurred_at < now() - interval '90 days';
$$;
revoke all on function public.delete_old_interactions() from public, anon, authenticated;
