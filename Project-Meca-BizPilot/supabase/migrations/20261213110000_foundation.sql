-- BizPilot foundation — original schema (enums, core tables, RLS baseline).
--
-- Extracted verbatim from supabase/schema.sql lines 1-233 (the foundation
-- section of the consolidated reference), plus the owner-membership trigger
-- and owner-only businesses UPDATE policy that exist on the hosted database
-- but were never in the repo files.
--
-- FRESH INSTALLS ONLY: this migration is intentionally NOT idempotent-guarded.
-- It must never be applied to a database that already has these objects
-- (in particular, never blindly to the existing hosted database, which is
-- reconciled separately). Applying it to a non-empty database fails safe on
-- the first duplicate object.
--
-- Depends on: the auth schema provided by Supabase (auth.users, auth.uid()).
-- Followed by 20261213120000_bizpilot_backend_contract.sql.

-- BizPilot / Project Meca — PostgreSQL starter schema
-- Run in a new Supabase project. Review policies and test with separate users before production.
create extension if not exists pgcrypto;

create type public.currency_code as enum ('KES','USD','GBP','EUR','UGX','TZS','RWF','BIF','SSP','CDF','SOS','ZAR','NGN','GHS');
create type public.payment_method as enum ('cash','mpesa','card','bank_transfer','credit','cheque','other');
create type public.document_status as enum ('draft','sent','paid','partially_paid','overdue','void');

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  business_type text not null default 'retail',
  phone text,
  email text,
  address text,
  country_code char(2) not null default 'KE',
  base_currency public.currency_code not null default 'KES',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.business_members (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','admin','manager','cashier','viewer')),
  created_at timestamptz not null default now(),
  primary key (business_id,user_id)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now(),
  unique (business_id,id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  sku text,
  name text not null,
  description text,
  unit text not null default 'piece',
  sale_price_minor bigint not null default 0 check (sale_price_minor >= 0),
  cost_price_minor bigint not null default 0 check (cost_price_minor >= 0),
  currency public.currency_code not null default 'KES',
  quantity_on_hand numeric(14,3) not null default 0,
  reorder_level numeric(14,3) not null default 0,
  target_stock_level numeric(14,3) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (business_id,sku),
  unique (business_id,id)
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid,
  sale_number text not null,
  sold_at timestamptz not null default now(),
  currency public.currency_code not null default 'KES',
  subtotal_minor bigint not null default 0 check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  total_minor bigint not null default 0 check (total_minor >= 0),
  payment_method public.payment_method not null default 'cash',
  amount_paid_minor bigint not null default 0 check (amount_paid_minor >= 0),
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (business_id,customer_id) references public.customers(business_id,id),
  unique (business_id,sale_number),
  unique (business_id,id)
);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  sale_id uuid not null,
  product_id uuid,
  description text not null,
  quantity numeric(14,3) not null check (quantity > 0),
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0),
  currency public.currency_code not null,
  cost_price_minor bigint not null default 0 check (cost_price_minor >= 0),
  foreign key (business_id,sale_id) references public.sales(business_id,id) on delete cascade,
  foreign key (business_id,product_id) references public.products(business_id,id)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category text not null,
  description text,
  amount_minor bigint not null check (amount_minor > 0),
  currency public.currency_code not null default 'KES',
  payment_method public.payment_method not null default 'cash',
  spent_at timestamptz not null default now(),
  receipt_reference text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null,
  movement_type text not null check (movement_type in ('opening','purchase','sale','return','adjustment','damage')),
  quantity_delta numeric(14,3) not null,
  reference text,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (business_id,product_id) references public.products(business_id,id)
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid,
  invoice_number text not null,
  status public.document_status not null default 'draft',
  issued_at date not null default current_date,
  due_at date,
  currency public.currency_code not null default 'KES',
  subtotal_minor bigint not null default 0,
  tax_minor bigint not null default 0,
  total_minor bigint not null default 0,
  amount_paid_minor bigint not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  foreign key (business_id,customer_id) references public.customers(business_id,id),
  unique (business_id,invoice_number),
  unique (business_id,id)
);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  invoice_id uuid not null,
  product_id uuid,
  description text not null,
  quantity numeric(14,3) not null check (quantity > 0),
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0),
  foreign key (business_id,invoice_id) references public.invoices(business_id,id) on delete cascade,
  foreign key (business_id,product_id) references public.products(business_id,id)
);

create table public.exchange_rates (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  from_currency public.currency_code not null,
  to_currency public.currency_code not null,
  rate numeric(20,10) not null check (rate > 0),
  effective_at timestamptz not null,
  source text not null,
  created_at timestamptz not null default now(),
  check (from_currency <> to_currency)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_products_business on public.products(business_id);
create index idx_sales_business_date on public.sales(business_id,sold_at desc);
create index idx_expenses_business_date on public.expenses(business_id,spent_at desc);
create index idx_customers_business on public.customers(business_id);
create index idx_invoices_business_status on public.invoices(business_id,status);
create index idx_stock_movements_product_date on public.stock_movements(business_id,product_id,created_at desc);

-- Security baseline: enable RLS on every tenant-owned table.
-- Membership-based policies are provided for core tables. Extend and test policies
-- for all tables before production deployment.
create or replace function public.is_business_member(target_business uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.business_members bm where bm.business_id = target_business and bm.user_id = auth.uid()) $$;

alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.expenses enable row level security;
alter table public.stock_movements enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.exchange_rates enable row level security;
alter table public.audit_logs enable row level security;

create policy "business members can read business" on public.businesses for select using (public.is_business_member(id));
create policy "owners can create business" on public.businesses for insert with check (owner_id = auth.uid());
create policy "members can read members" on public.business_members for select using (public.is_business_member(business_id));
create policy "members can read customers" on public.customers for select using (public.is_business_member(business_id));
create policy "members can manage customers" on public.customers for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));
create policy "members can read products" on public.products for select using (public.is_business_member(business_id));
create policy "members can manage products" on public.products for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));
create policy "members can read sales" on public.sales for select using (public.is_business_member(business_id));
create policy "members can manage sales" on public.sales for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));
create policy "members can read sale items" on public.sale_items for select using (public.is_business_member(business_id));
create policy "members can manage sale items" on public.sale_items for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));
create policy "members can read expenses" on public.expenses for select using (public.is_business_member(business_id));
create policy "members can manage expenses" on public.expenses for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));
create policy "members can read stock movements" on public.stock_movements for select using (public.is_business_member(business_id));
create policy "members can manage stock movements" on public.stock_movements for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));
create policy "members can read invoices" on public.invoices for select using (public.is_business_member(business_id));
create policy "members can manage invoices" on public.invoices for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));
create policy "members can read invoice items" on public.invoice_items for select using (public.is_business_member(business_id));
create policy "members can manage invoice items" on public.invoice_items for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));
create policy "members can read exchange rates" on public.exchange_rates for select using (public.is_business_member(business_id));
create policy "members can manage exchange rates" on public.exchange_rates for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));
create policy "members can read audit logs" on public.audit_logs for select using (public.is_business_member(business_id));

-- NOTE: The first user/business onboarding transaction must create the business and
-- its owner membership atomically using a trusted server-side function or backend.
-- Do not expose service-role credentials to the browser.


-- Owner-membership trigger (reproduced from the hosted database definition,
-- owner-verified: SECURITY DEFINER, inserts the new owner into business_members
-- with ON CONFLICT DO NOTHING). Preserved so fresh installs reproduce hosted
-- onboarding behavior. create_business_workspace also inserts the membership
-- (with its own ON CONFLICT DO NOTHING in the contract migration), so exactly
-- one owner row exists whichever path fires first.
create or replace function public.add_business_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.business_members (business_id, user_id, role)
  values (NEW.id, NEW.owner_id, 'owner')
  on conflict (business_id, user_id) do nothing;
  return NEW;
end;
$$;

create trigger on_business_created_add_owner
  after insert on public.businesses
  for each row execute function public.add_business_owner_membership();

-- Business profile updates are owner-only (matches the hosted policy).
-- Do not add a permissive member-wide UPDATE policy: permissive policies OR
-- together, which would silently widen this restriction.
create policy "owners can update business"
  on public.businesses for update
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());
