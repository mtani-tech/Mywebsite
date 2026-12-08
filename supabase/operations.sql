-- MTANI TECH operations management and database-generated audit trail.
-- Run after supabase/schema.sql in the Supabase SQL Editor.
-- Admin checks use app_metadata.role, matching the existing product and order policies.

create table if not exists public.service_jobs (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  customer_phone text check (customer_phone is null or char_length(customer_phone) <= 40),
  device text not null check (char_length(device) between 1 and 120),
  issue text not null check (char_length(issue) between 1 and 160),
  details text check (details is null or char_length(details) <= 1500),
  status text not null default 'received' check (status in ('received','in_progress','waiting_parts','ready','completed','cancelled')),
  assigned_to text check (assigned_to is null or char_length(assigned_to) <= 120),
  quoted_price numeric(12,0) not null default 0 check (quoted_price >= 0),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists service_jobs_created_at_idx on public.service_jobs (created_at desc);
create index if not exists service_jobs_status_idx on public.service_jobs (status);

create table if not exists public.activity_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  record_id text not null,
  actor_id uuid references auth.users(id) on delete set null default auth.uid(),
  occurred_at timestamptz not null default now()
);

create index if not exists activity_log_occurred_at_idx on public.activity_log (occurred_at desc);

alter table public.service_jobs enable row level security;
alter table public.activity_log enable row level security;

grant select, insert, update, delete on public.service_jobs to authenticated;
grant select on public.activity_log to authenticated;
grant usage, select on sequence public.activity_log_id_seq to authenticated;

drop policy if exists "Admins can manage service jobs" on public.service_jobs;
create policy "Admins can manage service jobs" on public.service_jobs
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can read activity log" on public.activity_log;
create policy "Admins can read activity log" on public.activity_log
  for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Keep timestamps current when an admin edits a job.
create or replace function public.set_service_job_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists service_jobs_set_updated_at on public.service_jobs;
create trigger service_jobs_set_updated_at
  before update on public.service_jobs
  for each row execute function public.set_service_job_updated_at();

-- A database trigger records row changes without accepting browser-authored audit entries.
create or replace function public.audit_operations_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  changed_row jsonb;
begin
  if tg_op = 'DELETE' then
    changed_row := to_jsonb(old);
  else
    changed_row := to_jsonb(new);
  end if;

  insert into public.activity_log (table_name, action, record_id, actor_id)
  values (tg_table_name, tg_op, coalesce(changed_row ->> 'id', 'unknown'), auth.uid());

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.audit_operations_change() from public, anon, authenticated;

drop trigger if exists products_audit_change on public.products;
create trigger products_audit_change
  after insert or update or delete on public.products
  for each row execute function public.audit_operations_change();

drop trigger if exists orders_audit_change on public.orders;
create trigger orders_audit_change
  after insert or update or delete on public.orders
  for each row execute function public.audit_operations_change();

drop trigger if exists service_jobs_audit_change on public.service_jobs;
create trigger service_jobs_audit_change
  after insert or update or delete on public.service_jobs
  for each row execute function public.audit_operations_change();
