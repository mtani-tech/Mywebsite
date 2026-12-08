-- Run in Supabase SQL Editor to prepare the existing products table for goods and accessories.
-- This is an idempotent migration and does not create a separate database per product.
-- Run supabase/schema.sql first if the products table does not exist.

alter table public.products add column if not exists vendor_name text;
alter table public.products add column if not exists stock_quantity integer not null default 0;
alter table public.products add column if not exists product_type text not null default 'physical';
alter table public.products add column if not exists download_url text;
alter table public.products add column if not exists updated_at timestamptz not null default now();

alter table public.products drop constraint if exists products_stock_quantity_nonnegative;
alter table public.products add constraint products_stock_quantity_nonnegative check (stock_quantity >= 0);
alter table public.products drop constraint if exists products_price_nonnegative;
alter table public.products add constraint products_price_nonnegative check (price >= 0);

create index if not exists products_active_category_created_idx
  on public.products (category, created_at desc) where active = true;

alter table public.products enable row level security;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

drop policy if exists "Anyone can read active products; admins can read all" on public.products;
create policy "Anyone can read active products; admins can read all" on public.products
  for select to anon, authenticated
  using (active or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products" on public.products
  for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products" on public.products
  for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products" on public.products
  for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create or replace function public.set_product_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_product_updated_at();
