-- BizPilot / Project Meca — consolidated schema reference (NOT a migration).
-- Sections mirror supabase/migrations/ in order:
--   foundation   (20261213110000)  lines 1-233 + owner trigger/policy before the contract header
--   contract     (20261213120000)  next section
--   audit        (20261213180000)
--   barcode      (20261213190000)
--   recurring    (20261213200000)
--   staff roles  (20261213210000)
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

-- ===========================================================================
-- Backend contract (tables + RPCs the app calls). Identical to
-- supabase/migrations/20261213120000_bizpilot_backend_contract.sql so a
-- fresh install from this file alone is complete. Idempotent.
-- ===========================================================================
-- BizPilot backend contract — the tables, columns and RPCs the web app calls.
--
-- schema.sql (the original starter schema) is missing most of what the
-- deployed client expects: supplier/purchase/payment tables and every
-- write-path RPC (record_inventory_sale, record_customer_payment,
-- create_business_workspace, invoice/purchase/stock RPCs, ...). Applying
-- this migration to a database created from schema.sql makes the repo
-- reproducible end-to-end. It is idempotent (IF NOT EXISTS / CREATE OR
-- REPLACE) so it is also safe to re-run.
--
-- APPLY-WITH-CARE: if your live project already has these RPCs from
-- undocumented migrations, review this file against them first —
-- CREATE OR REPLACE FUNCTION will overwrite same-signature definitions.
-- Semantics below are derived from the client call sites; in particular:
--   * record_customer_payment does NOT update sales.amount_paid_minor.
--     The client derives paid-per-sale as amount_paid_minor (initial
--     payment at sale time) + SUM(customer_payments). Updating
--     amount_paid_minor here would double-count.
--   * record_supplier_payment / record_invoice_payment DO maintain
--     purchases.amount_paid_minor / invoices.amount_paid_minor, because
--     those columns are the paid trackers the client reads.
--   * Money is integer minor units; quantities are numeric(14,3).

-- ---------------------------------------------------------------------------
-- Enum widening (onboarding offers these currencies; UI offers 'cheque')
-- ---------------------------------------------------------------------------
alter type public.currency_code add value if not exists 'UGX';
alter type public.currency_code add value if not exists 'TZS';
alter type public.currency_code add value if not exists 'RWF';
alter type public.currency_code add value if not exists 'BIF';
alter type public.currency_code add value if not exists 'SSP';
alter type public.currency_code add value if not exists 'CDF';
alter type public.currency_code add value if not exists 'SOS';
alter type public.currency_code add value if not exists 'ZAR';
alter type public.currency_code add value if not exists 'NGN';
alter type public.currency_code add value if not exists 'GHS';
alter type public.payment_method add value if not exists 'cheque';

-- ---------------------------------------------------------------------------
-- Missing columns the client selects/writes
-- ---------------------------------------------------------------------------
alter table public.products
  add column if not exists target_stock_level numeric(14,3) not null default 0;

alter table public.sale_items
  add column if not exists cost_price_minor bigint not null default 0;

-- UI treats description as optional; schema said NOT NULL and the client
-- sent NULL, which failed the constraint. Allow NULL (client also now
-- sends an empty string, which satisfies both old and new schemas).
alter table public.expenses alter column description drop not null;

-- ---------------------------------------------------------------------------
-- Missing tables
-- ---------------------------------------------------------------------------
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  address text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id)
);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  supplier_id uuid not null,
  purchase_number text not null,
  purchased_at timestamptz not null default now(),
  currency public.currency_code not null default 'KES',
  total_minor bigint not null default 0 check (total_minor >= 0),
  amount_paid_minor bigint not null default 0 check (amount_paid_minor >= 0),
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (business_id, supplier_id) references public.suppliers(business_id, id),
  unique (business_id, purchase_number),
  unique (business_id, id)
);

create table if not exists public.purchase_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  purchase_id uuid not null,
  product_id uuid,
  description text not null default '',
  quantity numeric(14,3) not null check (quantity > 0),
  unit_cost_minor bigint not null check (unit_cost_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0),
  currency public.currency_code not null default 'KES',
  foreign key (business_id, purchase_id) references public.purchases(business_id, id) on delete cascade,
  foreign key (business_id, product_id) references public.products(business_id, id)
);

create table if not exists public.supplier_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  purchase_id uuid not null,
  amount_minor bigint not null check (amount_minor > 0),
  payment_method public.payment_method not null default 'cash',
  notes text,
  paid_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (business_id, purchase_id) references public.purchases(business_id, id) on delete cascade
);

create table if not exists public.customer_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  sale_id uuid not null,
  amount_minor bigint not null check (amount_minor > 0),
  payment_method public.payment_method not null default 'cash',
  notes text,
  received_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (business_id, sale_id) references public.sales(business_id, id) on delete cascade
);

create table if not exists public.invoice_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  invoice_id uuid not null,
  amount_minor bigint not null check (amount_minor > 0),
  currency public.currency_code not null default 'KES',
  payment_date date not null default current_date,
  payment_method public.payment_method not null default 'cash',
  reference text,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (business_id, invoice_id) references public.invoices(business_id, id) on delete cascade
);

create index if not exists idx_suppliers_business on public.suppliers(business_id);
create index if not exists idx_purchases_business_supplier on public.purchases(business_id, supplier_id);
create index if not exists idx_supplier_payments_purchase on public.supplier_payments(purchase_id);
create index if not exists idx_customer_payments_sale on public.customer_payments(sale_id);
create index if not exists idx_invoice_payments_invoice on public.invoice_payments(invoice_id);

-- ---------------------------------------------------------------------------
-- RLS: enable + membership policies for the new tables, and allow members
-- to update their business (settings page). Previously businesses had
-- only SELECT/INSERT policies, so every profile save was RLS-denied.
-- ---------------------------------------------------------------------------
alter table public.suppliers enable row level security;
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.supplier_payments enable row level security;
alter table public.customer_payments enable row level security;
alter table public.invoice_payments enable row level security;

drop policy if exists "members can read suppliers" on public.suppliers;
drop policy if exists "members can manage suppliers" on public.suppliers;
create policy "members can read suppliers" on public.suppliers for select using (public.is_business_member(business_id));
create policy "members can manage suppliers" on public.suppliers for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));

drop policy if exists "members can read purchases" on public.purchases;
drop policy if exists "members can manage purchases" on public.purchases;
create policy "members can read purchases" on public.purchases for select using (public.is_business_member(business_id));
create policy "members can manage purchases" on public.purchases for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));

drop policy if exists "members can read purchase items" on public.purchase_items;
drop policy if exists "members can manage purchase items" on public.purchase_items;
create policy "members can read purchase items" on public.purchase_items for select using (public.is_business_member(business_id));
create policy "members can manage purchase items" on public.purchase_items for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));

drop policy if exists "members can read supplier payments" on public.supplier_payments;
drop policy if exists "members can manage supplier payments" on public.supplier_payments;
create policy "members can read supplier payments" on public.supplier_payments for select using (public.is_business_member(business_id));
create policy "members can manage supplier payments" on public.supplier_payments for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));

drop policy if exists "members can read customer payments" on public.customer_payments;
drop policy if exists "members can manage customer payments" on public.customer_payments;
create policy "members can read customer payments" on public.customer_payments for select using (public.is_business_member(business_id));
create policy "members can manage customer payments" on public.customer_payments for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));

drop policy if exists "members can read invoice payments" on public.invoice_payments;
drop policy if exists "members can manage invoice payments" on public.invoice_payments;
create policy "members can read invoice payments" on public.invoice_payments for select using (public.is_business_member(business_id));
create policy "members can manage invoice payments" on public.invoice_payments for all using (public.is_business_member(business_id)) with check (public.is_business_member(business_id));

-- NOTE: no businesses UPDATE policy is created here. The foundation
-- migration owns the owner-only "owners can update business" policy
-- (owner_id = auth.uid()), matching the hosted database. A member-wide
-- permissive policy here would OR-combine with it and widen access.

-- ---------------------------------------------------------------------------
-- Document-number sequences
-- ---------------------------------------------------------------------------
create sequence if not exists public.sale_number_seq;
create sequence if not exists public.purchase_number_seq;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.safe_payment_method(v text)
returns public.payment_method
language sql immutable
as $$
  select case
    when v in ('cash','mpesa','card','bank_transfer','credit','cheque','other')
      then v::public.payment_method
    else 'other'::public.payment_method
  end
$$;

create or replace function public.assert_business_member(p_business_id uuid)
returns void
language plpgsql
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  if not public.is_business_member(p_business_id) then
    raise exception 'Not a member of this business';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Onboarding: business + owner membership, atomically and idempotently.
-- Serialized per user so concurrent submissions cannot create duplicates.
-- ---------------------------------------------------------------------------
create or replace function public.create_business_workspace(
  p_name text,
  p_business_type text,
  p_country_code text,
  p_base_currency text,
  p_phone text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_owner uuid := auth.uid();
  v_business_id uuid;
begin
  if v_owner is null then
    raise exception 'Not signed in';
  end if;

  perform pg_advisory_xact_lock(hashtext('bizpilot:create_workspace:' || v_owner::text));

  select business_id into v_business_id
  from public.business_members
  where user_id = v_owner
  order by created_at
  limit 1;

  if v_business_id is not null then
    return v_business_id;
  end if;

  insert into public.businesses (owner_id, name, business_type, phone, country_code, base_currency)
  values (
    v_owner,
    p_name,
    coalesce(nullif(p_business_type, ''), 'retail'),
    p_phone,
    coalesce(nullif(p_country_code, ''), 'KE')::char(2),
    coalesce(nullif(p_base_currency, ''), 'KES')::public.currency_code
  )
  returning id into v_business_id;

  insert into public.business_members (business_id, user_id, role)
  values (v_business_id, v_owner, 'owner')
  on conflict (business_id, user_id) do nothing; -- trigger may have inserted already

  return v_business_id;
end
$$;

-- ---------------------------------------------------------------------------
-- Sales
-- ---------------------------------------------------------------------------
create or replace function public.record_inventory_sale(
  p_business_id uuid,
  p_items jsonb,
  p_customer_id uuid,
  p_discount_minor bigint,
  p_tax_minor bigint,
  p_amount_paid_minor bigint,
  p_payment_method text,
  p_notes text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty numeric;
  v_unit_price bigint;
  v_line bigint;
  v_subtotal bigint := 0;
  v_discount bigint := coalesce(p_discount_minor, 0);
  v_tax bigint := coalesce(p_tax_minor, 0);
  v_paid bigint := coalesce(p_amount_paid_minor, 0);
  v_total bigint;
  v_currency public.currency_code;
  v_sale_number text;
  v_sale_id uuid;
begin
  perform public.assert_business_member(p_business_id);

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'A sale must contain at least one item';
  end if;
  if v_discount < 0 or v_tax < 0 or v_paid < 0 then
    raise exception 'Discount, tax and amount paid cannot be negative';
  end if;

  if p_customer_id is not null and not exists (
    select 1 from public.customers c
    where c.id = p_customer_id and c.business_id = p_business_id
  ) then
    raise exception 'Customer not found in this business';
  end if;

  v_sale_number := 'S-' || to_char(now(), 'YYYYMMDD') || '-'
    || lpad(nextval('public.sale_number_seq')::text, 6, '0');

  -- Pass 1: validate every line and lock the product rows so stock
  -- cannot change between the check and the decrement below.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;

    if v_qty is null or v_qty <= 0 then
      raise exception 'Each sale item quantity must be greater than zero';
    end if;
    if v_unit_price is null or v_unit_price < 0 then
      raise exception 'Each sale item price cannot be negative';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and business_id = p_business_id
    for update;

    if not found then
      raise exception 'Product not found in this business';
    end if;

    if v_currency is null then
      v_currency := v_product.currency;
    elsif v_currency <> v_product.currency then
      raise exception 'All items in a sale must use the same currency';
    end if;

    if v_product.quantity_on_hand < v_qty then
      raise exception 'Insufficient stock for %', v_product.name;
    end if;

    v_subtotal := v_subtotal + round(v_qty * v_unit_price)::bigint;
  end loop;

  if v_discount > v_subtotal then
    raise exception 'Discount cannot exceed the subtotal';
  end if;

  v_total := v_subtotal - v_discount + v_tax;
  if v_paid > v_total then
    v_paid := v_total; -- client caps too; never record overpayment as paid
  end if;

  insert into public.sales (
    business_id, customer_id, sale_number, sold_at, currency,
    subtotal_minor, discount_minor, tax_minor, total_minor,
    payment_method, amount_paid_minor, notes, created_by
  ) values (
    p_business_id, p_customer_id, v_sale_number, now(), v_currency,
    v_subtotal, v_discount, v_tax, v_total,
    public.safe_payment_method(p_payment_method), v_paid, p_notes, auth.uid()
  )
  returning id into v_sale_id;

  -- Pass 2: decrement stock, record movements and snapshot line costs.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;
    v_line := round(v_qty * v_unit_price)::bigint;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and business_id = p_business_id
    for update;

    update public.products
    set quantity_on_hand = quantity_on_hand - v_qty
    where id = v_product.id;

    insert into public.stock_movements (
      business_id, product_id, movement_type, quantity_delta, reference, created_by
    ) values (
      p_business_id, v_product.id, 'sale', -v_qty, v_sale_number, auth.uid()
    );

    insert into public.sale_items (
      business_id, sale_id, product_id, description, quantity,
      unit_price_minor, line_total_minor, currency, cost_price_minor
    ) values (
      p_business_id, v_sale_id, v_product.id, v_product.name, v_qty,
      v_unit_price, v_line, v_currency, v_product.cost_price_minor
    );
  end loop;

  return v_sale_id;
end
$$;

create or replace function public.record_customer_payment(
  p_business_id uuid,
  p_sale_id uuid,
  p_amount_minor bigint,
  p_payment_method text,
  p_notes text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_sale public.sales%rowtype;
  v_existing bigint;
  v_balance bigint;
  v_payment_id uuid;
begin
  perform public.assert_business_member(p_business_id);

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;

  select * into v_sale
  from public.sales
  where id = p_sale_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Sale not found in this business';
  end if;

  select coalesce(sum(amount_minor), 0) into v_existing
  from public.customer_payments
  where sale_id = p_sale_id and business_id = p_business_id;

  -- Client balance: total - amount_paid_minor (initial payment)
  -- - SUM(customer_payments). We must NOT also bump amount_paid_minor.
  v_balance := v_sale.total_minor - v_sale.amount_paid_minor - v_existing;

  if p_amount_minor > v_balance then
    raise exception 'Payment exceeds the outstanding balance';
  end if;

  insert into public.customer_payments (
    business_id, sale_id, amount_minor, payment_method, notes, received_at, created_by
  ) values (
    p_business_id, p_sale_id, p_amount_minor,
    public.safe_payment_method(p_payment_method), p_notes, now(), auth.uid()
  )
  returning id into v_payment_id;

  return v_payment_id;
end
$$;

create or replace function public.assign_sale_customer(
  p_business_id uuid,
  p_sale_id uuid,
  p_customer_id uuid
)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.assert_business_member(p_business_id);

  if not exists (
    select 1 from public.sales
    where id = p_sale_id and business_id = p_business_id
  ) then
    raise exception 'Sale not found in this business';
  end if;

  if not exists (
    select 1 from public.customers
    where id = p_customer_id and business_id = p_business_id
  ) then
    raise exception 'Customer not found in this business';
  end if;

  update public.sales
  set customer_id = p_customer_id
  where id = p_sale_id and business_id = p_business_id;
end
$$;

-- ---------------------------------------------------------------------------
-- Inventory
-- ---------------------------------------------------------------------------
create or replace function public.create_inventory_product(
  p_business_id uuid,
  p_name text,
  p_sku text,
  p_description text,
  p_unit text,
  p_sale_price_minor bigint,
  p_cost_price_minor bigint,
  p_currency text,
  p_quantity numeric,
  p_reorder_level numeric
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_currency public.currency_code;
  v_product_id uuid;
begin
  perform public.assert_business_member(p_business_id);

  if coalesce(p_name, '') = '' then
    raise exception 'Product name is required';
  end if;
  if coalesce(p_sale_price_minor, 0) < 0 or coalesce(p_cost_price_minor, 0) < 0 then
    raise exception 'Product prices cannot be negative';
  end if;
  if coalesce(p_quantity, 0) < 0 or coalesce(p_reorder_level, 0) < 0 then
    raise exception 'Quantity and reorder level cannot be negative';
  end if;

  if p_currency is null or p_currency = '' then
    select base_currency into v_currency
    from public.businesses where id = p_business_id;
  else
    v_currency := p_currency::public.currency_code;
  end if;

  insert into public.products (
    business_id, sku, name, description, unit,
    sale_price_minor, cost_price_minor, currency,
    quantity_on_hand, reorder_level
  ) values (
    p_business_id, p_sku, p_name, p_description, coalesce(p_unit, 'piece'),
    coalesce(p_sale_price_minor, 0), coalesce(p_cost_price_minor, 0), v_currency,
    coalesce(p_quantity, 0), coalesce(p_reorder_level, 0)
  )
  returning id into v_product_id;

  if coalesce(p_quantity, 0) > 0 then
    insert into public.stock_movements (
      business_id, product_id, movement_type, quantity_delta, notes, created_by
    ) values (
      p_business_id, v_product_id, 'opening', p_quantity, 'Opening stock', auth.uid()
    );
  end if;

  return v_product_id;
end
$$;

create or replace function public.adjust_inventory_stock(
  p_business_id uuid,
  p_product_id uuid,
  p_direction text,
  p_quantity numeric,
  p_notes text,
  p_reference text
)
returns numeric
language plpgsql security definer set search_path = public
as $$
declare
  v_product public.products%rowtype;
  v_delta numeric;
  v_new_qty numeric;
begin
  perform public.assert_business_member(p_business_id);

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Adjustment quantity must be greater than zero';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Product not found in this business';
  end if;

  v_delta := case p_direction
    when 'increase' then p_quantity
    when 'decrease' then -p_quantity
    else null
  end;

  if v_delta is null then
    raise exception 'Direction must be increase or decrease';
  end if;

  v_new_qty := v_product.quantity_on_hand + v_delta;

  if v_new_qty < 0 then
    raise exception 'Insufficient stock for %', v_product.name;
  end if;

  update public.products
  set quantity_on_hand = v_new_qty
  where id = v_product.id;

  insert into public.stock_movements (
    business_id, product_id, movement_type, quantity_delta, reference, notes, created_by
  ) values (
    p_business_id, v_product.id, 'adjustment', v_delta, p_reference, p_notes, auth.uid()
  );

  return v_new_qty;
end
$$;

create or replace function public.update_inventory_product_details(
  p_business_id uuid,
  p_product_id uuid,
  p_sku text,
  p_sale_price_minor bigint,
  p_cost_price_minor bigint
)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.assert_business_member(p_business_id);

  if coalesce(p_sale_price_minor, 0) < 0 or coalesce(p_cost_price_minor, 0) < 0 then
    raise exception 'Product prices cannot be negative';
  end if;

  if not exists (
    select 1 from public.products
    where id = p_product_id and business_id = p_business_id
  ) then
    raise exception 'Product not found in this business';
  end if;

  update public.products
  set sku = p_sku,
      sale_price_minor = coalesce(p_sale_price_minor, 0),
      cost_price_minor = coalesce(p_cost_price_minor, 0)
  where id = p_product_id and business_id = p_business_id;
end
$$;

create or replace function public.update_inventory_product_levels(
  p_business_id uuid,
  p_product_id uuid,
  p_quantity numeric,
  p_reorder_level numeric,
  p_target_stock_level numeric,
  p_notes text
)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_product public.products%rowtype;
  v_delta numeric;
begin
  perform public.assert_business_member(p_business_id);

  if coalesce(p_quantity, 0) < 0 or coalesce(p_reorder_level, 0) < 0
     or coalesce(p_target_stock_level, 0) < 0 then
    raise exception 'Quantities cannot be negative';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Product not found in this business';
  end if;

  v_delta := coalesce(p_quantity, 0) - v_product.quantity_on_hand;

  update public.products
  set quantity_on_hand = coalesce(p_quantity, 0),
      reorder_level = coalesce(p_reorder_level, 0),
      target_stock_level = coalesce(p_target_stock_level, 0)
  where id = v_product.id;

  if v_delta <> 0 then
    insert into public.stock_movements (
      business_id, product_id, movement_type, quantity_delta, notes, created_by
    ) values (
      p_business_id, v_product.id, 'adjustment', v_delta,
      coalesce(p_notes, 'Manual inventory update'), auth.uid()
    );
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Purchases & supplier payments
-- ---------------------------------------------------------------------------
create or replace function public.record_inventory_purchase(
  p_business_id uuid,
  p_supplier_id uuid,
  p_items jsonb,
  p_amount_paid_minor bigint,
  p_payment_method text,
  p_notes text
)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty numeric;
  v_unit_cost bigint;
  v_total bigint := 0;
  v_paid bigint := coalesce(p_amount_paid_minor, 0);
  v_currency public.currency_code;
  v_purchase_number text;
  v_purchase_id uuid;
begin
  perform public.assert_business_member(p_business_id);

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'A purchase must contain at least one item';
  end if;
  if v_paid < 0 then
    raise exception 'Amount paid cannot be negative';
  end if;

  if not exists (
    select 1 from public.suppliers
    where id = p_supplier_id and business_id = p_business_id
  ) then
    raise exception 'Supplier not found in this business';
  end if;

  select base_currency into v_currency
  from public.businesses where id = p_business_id;

  -- Pass 1: validate + lock products, compute total.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_cost := (v_item->>'unit_cost_minor')::bigint;

    if v_qty is null or v_qty <= 0 then
      raise exception 'Each purchase item quantity must be greater than zero';
    end if;
    if v_unit_cost is null or v_unit_cost < 0 then
      raise exception 'Each purchase item cost cannot be negative';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and business_id = p_business_id
    for update;

    if not found then
      raise exception 'Product not found in this business';
    end if;

    if v_product.currency <> v_currency then
      raise exception 'Product % is priced in %, purchases use the business currency %',
        v_product.name, v_product.currency, v_currency;
    end if;

    v_total := v_total + round(v_qty * v_unit_cost)::bigint;
  end loop;

  if v_paid > v_total then
    v_paid := v_total;
  end if;

  v_purchase_number := 'P-' || to_char(now(), 'YYYYMMDD') || '-'
    || lpad(nextval('public.purchase_number_seq')::text, 6, '0');

  insert into public.purchases (
    business_id, supplier_id, purchase_number, purchased_at, currency,
    total_minor, amount_paid_minor, notes, created_by
  ) values (
    p_business_id, p_supplier_id, v_purchase_number, now(), v_currency,
    v_total, v_paid, p_notes, auth.uid()
  )
  returning id into v_purchase_id;

  -- Pass 2: stock in, movements, item rows.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_cost := (v_item->>'unit_cost_minor')::bigint;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and business_id = p_business_id
    for update;

    update public.products
    set quantity_on_hand = quantity_on_hand + v_qty,
        cost_price_minor = v_unit_cost
    where id = v_product.id;

    insert into public.stock_movements (
      business_id, product_id, movement_type, quantity_delta, reference, notes, created_by
    ) values (
      p_business_id, v_product.id, 'purchase', v_qty, v_purchase_number, p_notes, auth.uid()
    );

    insert into public.purchase_items (
      business_id, purchase_id, product_id, description, quantity,
      unit_cost_minor, line_total_minor, currency
    ) values (
      p_business_id, v_purchase_id, v_product.id, v_product.name, v_qty,
      v_unit_cost, round(v_qty * v_unit_cost)::bigint, v_currency
    );
  end loop;

  if v_paid > 0 then
    insert into public.supplier_payments (
      business_id, purchase_id, amount_minor, payment_method, notes, paid_at, created_by
    ) values (
      p_business_id, v_purchase_id, v_paid,
      public.safe_payment_method(p_payment_method), p_notes, now(), auth.uid()
    );
  end if;

  return v_purchase_number;
end
$$;

create or replace function public.record_supplier_payment(
  p_business_id uuid,
  p_purchase_id uuid,
  p_amount_minor bigint,
  p_payment_method text,
  p_notes text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_purchase public.purchases%rowtype;
  v_balance bigint;
  v_payment_id uuid;
begin
  perform public.assert_business_member(p_business_id);

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;

  select * into v_purchase
  from public.purchases
  where id = p_purchase_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Purchase not found in this business';
  end if;

  v_balance := v_purchase.total_minor - v_purchase.amount_paid_minor;

  if p_amount_minor > v_balance then
    raise exception 'Payment exceeds the outstanding balance';
  end if;

  insert into public.supplier_payments (
    business_id, purchase_id, amount_minor, payment_method, notes, paid_at, created_by
  ) values (
    p_business_id, p_purchase_id, p_amount_minor,
    public.safe_payment_method(p_payment_method), p_notes, now(), auth.uid()
  )
  returning id into v_payment_id;

  update public.purchases
  set amount_paid_minor = amount_paid_minor + p_amount_minor
  where id = v_purchase.id;

  return v_payment_id;
end
$$;

-- ---------------------------------------------------------------------------
-- Invoices
-- ---------------------------------------------------------------------------
create or replace function public.record_invoice_payment(
  p_business_id uuid,
  p_invoice_id uuid,
  p_amount_minor bigint,
  p_payment_date date,
  p_payment_method text,
  p_reference text,
  p_notes text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_invoice public.invoices%rowtype;
  v_balance bigint;
  v_new_paid bigint;
  v_payment_id uuid;
begin
  perform public.assert_business_member(p_business_id);

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;

  select * into v_invoice
  from public.invoices
  where id = p_invoice_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Invoice not found in this business';
  end if;

  if v_invoice.status = 'void' then
    raise exception 'A void invoice cannot receive payments';
  end if;

  v_balance := v_invoice.total_minor - v_invoice.amount_paid_minor;

  if p_amount_minor > v_balance then
    raise exception 'Payment exceeds the outstanding balance';
  end if;

  insert into public.invoice_payments (
    business_id, invoice_id, amount_minor, currency, payment_date,
    payment_method, reference, notes, created_by
  ) values (
    p_business_id, p_invoice_id, p_amount_minor, v_invoice.currency,
    coalesce(p_payment_date, current_date),
    public.safe_payment_method(p_payment_method), p_reference, p_notes, auth.uid()
  )
  returning id into v_payment_id;

  v_new_paid := v_invoice.amount_paid_minor + p_amount_minor;

  update public.invoices
  set amount_paid_minor = v_new_paid,
      status = case
        when v_new_paid >= total_minor then 'paid'::public.document_status
        else 'partially_paid'::public.document_status
      end
  where id = v_invoice.id;

  return v_payment_id;
end
$$;

create or replace function public.update_invoice_status(
  p_business_id uuid,
  p_invoice_id uuid,
  p_new_status text
)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_status public.document_status;
begin
  perform public.assert_business_member(p_business_id);

  begin
    v_status := p_new_status::public.document_status;
  exception when others then
    raise exception 'Invalid invoice status: %', p_new_status;
  end;

  if not exists (
    select 1 from public.invoices
    where id = p_invoice_id and business_id = p_business_id and status <> 'void'
  ) then
    raise exception 'Invoice not found in this business (or already void)';
  end if;

  update public.invoices
  set status = v_status
  where id = p_invoice_id and business_id = p_business_id;
end
$$;

create or replace function public.update_draft_invoice(
  p_business_id uuid,
  p_invoice_id uuid,
  p_customer_id uuid,
  p_issued_at date,
  p_due_at date,
  p_currency text,
  p_subtotal_minor bigint,
  p_tax_minor bigint,
  p_total_minor bigint,
  p_notes text,
  p_items jsonb
)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_invoice public.invoices%rowtype;
  v_item jsonb;
  v_qty numeric;
  v_unit_price bigint;
  v_subtotal bigint := 0;
begin
  perform public.assert_business_member(p_business_id);

  select * into v_invoice
  from public.invoices
  where id = p_invoice_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Invoice not found in this business';
  end if;

  if v_invoice.status <> 'draft' then
    raise exception 'Only draft invoices can be edited';
  end if;

  if v_invoice.amount_paid_minor <> 0 then
    raise exception 'An invoice with payments cannot be edited';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'An invoice must contain at least one item';
  end if;

  if p_customer_id is not null and not exists (
    select 1 from public.customers
    where id = p_customer_id and business_id = p_business_id
  ) then
    raise exception 'Customer not found in this business';
  end if;

  -- Recompute the subtotal from the lines so header and items cannot drift.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;
    if v_qty is null or v_qty <= 0 or v_unit_price is null or v_unit_price < 0 then
      raise exception 'Check item quantities and prices';
    end if;
    v_subtotal := v_subtotal + round(v_qty * v_unit_price)::bigint;
  end loop;

  delete from public.invoice_items where invoice_id = p_invoice_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;

    insert into public.invoice_items (
      business_id, invoice_id, product_id, description, quantity,
      unit_price_minor, line_total_minor
    ) values (
      p_business_id,
      p_invoice_id,
      nullif(v_item->>'product_id', '')::uuid,
      coalesce(v_item->>'description', ''),
      v_qty,
      v_unit_price,
      round(v_qty * v_unit_price)::bigint
    );
  end loop;

  update public.invoices
  set customer_id = p_customer_id,
      issued_at = coalesce(p_issued_at, issued_at),
      due_at = p_due_at,
      currency = coalesce(nullif(p_currency, ''), currency::text)::public.currency_code,
      subtotal_minor = v_subtotal,
      tax_minor = coalesce(p_tax_minor, 0),
      total_minor = v_subtotal + coalesce(p_tax_minor, 0),
      notes = p_notes,
      amount_paid_minor = 0
  where id = p_invoice_id;
end
$$;

-- Atomic invoice creation (header + items in one transaction).
create or replace function public.create_invoice(
  p_business_id uuid,
  p_customer_id uuid,
  p_invoice_number text,
  p_issued_at date,
  p_due_at date,
  p_currency text,
  p_tax_minor bigint,
  p_notes text,
  p_items jsonb
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_item jsonb;
  v_qty numeric;
  v_unit_price bigint;
  v_subtotal bigint := 0;
  v_invoice_id uuid;
begin
  perform public.assert_business_member(p_business_id);

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'An invoice must contain at least one item';
  end if;

  if p_customer_id is not null and not exists (
    select 1 from public.customers
    where id = p_customer_id and business_id = p_business_id
  ) then
    raise exception 'Customer not found in this business';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;
    if v_qty is null or v_qty <= 0 or v_unit_price is null or v_unit_price < 0 then
      raise exception 'Check item quantities and prices';
    end if;
    v_subtotal := v_subtotal + round(v_qty * v_unit_price)::bigint;
  end loop;

  insert into public.invoices (
    business_id, customer_id, invoice_number, status, issued_at, due_at,
    currency, subtotal_minor, tax_minor, total_minor, amount_paid_minor, notes
  ) values (
    p_business_id, p_customer_id, p_invoice_number, 'draft',
    coalesce(p_issued_at, current_date), p_due_at,
    coalesce(nullif(p_currency, ''), 'KES')::public.currency_code,
    v_subtotal, coalesce(p_tax_minor, 0),
    v_subtotal + coalesce(p_tax_minor, 0), 0, p_notes
  )
  returning id into v_invoice_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;

    insert into public.invoice_items (
      business_id, invoice_id, product_id, description, quantity,
      unit_price_minor, line_total_minor
    ) values (
      p_business_id,
      v_invoice_id,
      nullif(v_item->>'product_id', '')::uuid,
      coalesce(v_item->>'description', ''),
      v_qty,
      v_unit_price,
      round(v_qty * v_unit_price)::bigint
    );
  end loop;

  return v_invoice_id;
end
$$;
-- ===========================================================================
-- Audit trail (20261213180000_audit_trail.sql) — appended for fresh installs.
-- ===========================================================================
-- BizPilot audit trail — immutable activity log via row triggers.
--
-- Writes an audit_logs row for every INSERT/UPDATE/DELETE on the tables
-- below, whichever path wrote them (RPCs, direct client writes, or future
-- server code). Triggers (rather than application code) mean a code path
-- cannot silently skip auditing.
--
-- Actor: auth.uid() of the caller (present for both direct writes and
-- SECURITY DEFINER RPCs, which run with the caller's JWT claims).
-- Failure policy: an audit-write failure raises a WARNING and lets the
-- underlying financial write proceed — a broken audit row must never lose
-- a sale. The warning surfaces in Postgres logs for investigation.
--
-- Tamper protection: the app roles (anon/authenticated) get no INSERT,
-- UPDATE or DELETE grants on audit_logs and no RLS write policies exist,
-- so rows can only be created by this trigger (running as the function
-- owner) and read by business members (existing SELECT policy).
-- Idempotent: safe to re-run.

create or replace function public.audit_log_writer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_business_id uuid;
  v_entity_id uuid;
  v_details jsonb;
  v_action text;
begin
  if TG_TABLE_NAME = 'businesses' then
    v_business_id := coalesce(NEW.id, OLD.id);
  else
    v_business_id := coalesce(NEW.business_id, OLD.business_id);
  end if;

  if TG_TABLE_NAME = 'business_members' then
    v_entity_id := coalesce(NEW.user_id, OLD.user_id);
  else
    v_entity_id := coalesce(NEW.id, OLD.id);
  end if;

  if TG_OP = 'INSERT' then
    v_action := 'created';
    v_details := jsonb_build_object('after', to_jsonb(NEW));
  elsif TG_OP = 'UPDATE' then
    v_action := 'updated';
    v_details := jsonb_build_object('before', to_jsonb(OLD), 'after', to_jsonb(NEW));
  else
    v_action := 'deleted';
    v_details := jsonb_build_object('before', to_jsonb(OLD));
  end if;

  begin
    insert into public.audit_logs (business_id, actor_id, action, entity_type, entity_id, details)
    values (v_business_id, auth.uid(), v_action, TG_TABLE_NAME, v_entity_id, v_details);
  exception when others then
    raise warning 'audit_log_writer failed for table %: %', TG_TABLE_NAME, SQLERRM;
  end;

  return coalesce(NEW, OLD);
end;
$$;

create index if not exists idx_audit_logs_business_created
  on public.audit_logs (business_id, created_at desc);

-- Sales & money movements
drop trigger if exists trg_audit_sales on public.sales;
create trigger trg_audit_sales after insert or update or delete on public.sales
  for each row execute function public.audit_log_writer();

drop trigger if exists trg_audit_expenses on public.expenses;
create trigger trg_audit_expenses after insert or update or delete on public.expenses
  for each row execute function public.audit_log_writer();

drop trigger if exists trg_audit_stock_movements on public.stock_movements;
create trigger trg_audit_stock_movements after insert or update or delete on public.stock_movements
  for each row execute function public.audit_log_writer();

drop trigger if exists trg_audit_customer_payments on public.customer_payments;
create trigger trg_audit_customer_payments after insert or update or delete on public.customer_payments
  for each row execute function public.audit_log_writer();

drop trigger if exists trg_audit_invoice_payments on public.invoice_payments;
create trigger trg_audit_invoice_payments after insert or update or delete on public.invoice_payments
  for each row execute function public.audit_log_writer();

drop trigger if exists trg_audit_supplier_payments on public.supplier_payments;
create trigger trg_audit_supplier_payments after insert or update or delete on public.supplier_payments
  for each row execute function public.audit_log_writer();

-- Documents & purchasing
drop trigger if exists trg_audit_purchases on public.purchases;
create trigger trg_audit_purchases after insert or update or delete on public.purchases
  for each row execute function public.audit_log_writer();

drop trigger if exists trg_audit_invoices on public.invoices;
create trigger trg_audit_invoices after insert or update or delete on public.invoices
  for each row execute function public.audit_log_writer();

-- Catalogue & parties
drop trigger if exists trg_audit_products on public.products;
create trigger trg_audit_products after insert or update or delete on public.products
  for each row execute function public.audit_log_writer();

drop trigger if exists trg_audit_customers on public.customers;
create trigger trg_audit_customers after insert or update or delete on public.customers
  for each row execute function public.audit_log_writer();

drop trigger if exists trg_audit_suppliers on public.suppliers;
create trigger trg_audit_suppliers after insert or update or delete on public.suppliers
  for each row execute function public.audit_log_writer();

-- Workspace & membership administration
drop trigger if exists trg_audit_businesses on public.businesses;
create trigger trg_audit_businesses after insert or update or delete on public.businesses
  for each row execute function public.audit_log_writer();

drop trigger if exists trg_audit_business_members on public.business_members;
create trigger trg_audit_business_members after insert or update or delete on public.business_members
  for each row execute function public.audit_log_writer();

-- Immutable from the app's perspective: no writes for anon/authenticated.
revoke insert, update, delete on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;


-- ===========================================================================
-- Product barcodes (20261213190000_product_barcode.sql) — appended for fresh installs.
-- ===========================================================================
-- BizPilot product barcodes.
--
-- Adds an optional barcode per product (unique within a business).
-- The existing write RPCs are unchanged: the client writes this column
-- directly after create/update (RLS "members can manage products"
-- permits it, and the audit trigger records the change). SKU remains
-- the internal code; barcode is the scannable retail code.
-- Idempotent: safe to re-run.

alter table public.products
  add column if not exists barcode text;

update public.products set barcode = null where barcode = '';

create unique index if not exists idx_products_business_barcode
  on public.products (business_id, barcode)
  where barcode is not null;

comment on column public.products.barcode is
  'Optional retail barcode (EAN/UPC/etc.), unique per business. Nullable; SKU remains the internal code.';


-- ===========================================================================
-- Recurring expenses (20261213200000_recurring_expenses.sql) — appended for fresh installs.
-- ===========================================================================
-- BizPilot recurring expenses.
--
-- A recurring_expense describes a repeating bill (rent, data bundle…).
-- materialize_recurring_expenses() creates the due expense rows.
-- Idempotency: recurring_expense_runs has PRIMARY KEY (recurring_id,
-- due_date), and materialisation takes a per-row advisory lock, so
-- re-running (page load, retries, two tabs) can never double-post.
-- Deleting/editing a materialised expense does not rewrite history:
-- the run row keeps the link, and the schedule simply moves on.
-- Idempotent migration: safe to re-run.

create table if not exists public.recurring_expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category text not null check (char_length(btrim(category)) > 0),
  description text,
  amount_minor bigint not null check (amount_minor > 0),
  currency public.currency_code not null,
  payment_method public.payment_method not null default 'cash',
  receipt_reference text,
  frequency text not null check (frequency in ('weekly', 'monthly', 'quarterly', 'annually')),
  -- First due date (when created in the past, back-fills due occurrences).
  next_due_date date not null,
  end_date date,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recurring_expense_runs (
  recurring_id uuid not null references public.recurring_expenses(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  due_date date not null,
  expense_id uuid references public.expenses(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (recurring_id, due_date)
);

alter table public.expenses
  add column if not exists recurring_expense_id uuid
    references public.recurring_expenses(id) on delete set null;

create index if not exists idx_recurring_expenses_business_due
  on public.recurring_expenses (business_id, next_due_date)
  where is_active;
create index if not exists idx_recurring_expense_runs_business
  on public.recurring_expense_runs (business_id, due_date desc);

alter table public.recurring_expenses enable row level security;
alter table public.recurring_expense_runs enable row level security;

drop policy if exists "members can read recurring expenses" on public.recurring_expenses;
create policy "members can read recurring expenses"
  on public.recurring_expenses for select
  using (public.is_business_member(business_id));

drop policy if exists "members can manage recurring expenses" on public.recurring_expenses;
create policy "members can manage recurring expenses"
  on public.recurring_expenses for all
  using (public.is_business_member(business_id))
  with check (public.is_business_member(business_id));

drop policy if exists "members can read recurring expense runs" on public.recurring_expense_runs;
create policy "members can read recurring expense runs"
  on public.recurring_expense_runs for select
  using (public.is_business_member(business_id));

-- No direct client writes to runs: only the definer RPC below writes them.

create or replace function public.materialize_recurring_expenses(p_business_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rec record;
  v_i integer;
  v_due date;
  v_step interval;
  v_created integer := 0;
  v_expense_id uuid;
  v_inserted integer;
begin
  perform public.assert_business_member(p_business_id);

  for v_rec in
    select *
    from public.recurring_expenses
    where business_id = p_business_id
      and is_active
      and next_due_date <= current_date
      and (end_date is null or next_due_date <= end_date)
    order by next_due_date
    for update skip locked
  loop
    -- Serialize materialisation of this schedule across tabs/requests.
    perform pg_advisory_xact_lock(hashtext('recurring_expense:' || v_rec.id::text));

    v_step := case v_rec.frequency
      when 'weekly' then interval '7 days'
      when 'monthly' then interval '1 month'
      when 'quarterly' then interval '3 months'
      else interval '1 year'
    end;

    v_due := v_rec.next_due_date;
    -- Guard against pathological schedules (e.g. years of weekly dues).
    for v_i in 1..260 loop
      exit when v_due > current_date;
      exit when v_rec.end_date is not null and v_due > v_rec.end_date;

      insert into public.recurring_expense_runs (recurring_id, business_id, due_date)
      values (v_rec.id, p_business_id, v_due)
      on conflict (recurring_id, due_date) do nothing;
      get diagnostics v_inserted = row_count;

      if v_inserted > 0 then
        insert into public.expenses (
          business_id, category, description, amount_minor, currency,
          payment_method, spent_at, receipt_reference, recurring_expense_id, created_by
        ) values (
          p_business_id, v_rec.category, v_rec.description, v_rec.amount_minor,
          v_rec.currency, v_rec.payment_method,
          (v_due::timestamp at time zone 'Africa/Nairobi'),
          v_rec.receipt_reference, v_rec.id, auth.uid()
        )
        returning id into v_expense_id;

        update public.recurring_expense_runs
        set expense_id = v_expense_id
        where recurring_id = v_rec.id and due_date = v_due;

        v_created := v_created + 1;
      end if;

      v_due := (v_due + v_step)::date;
    end loop;

    update public.recurring_expenses
    set next_due_date = v_due,
        is_active = case
          when v_rec.end_date is not null and v_due > v_rec.end_date then false
          else is_active
        end,
        updated_at = now()
    where id = v_rec.id;
  end loop;

  return v_created;
end;
$$;


-- ===========================================================================
-- Staff roles (20261213210000_staff_roles.sql) — appended for fresh installs.
-- ===========================================================================
-- BizPilot staff roles — database-level enforcement.
--
-- Roles live in business_members.role (text with CHECK: owner, admin,
-- manager, cashier, viewer). They were never enforced: every policy
-- only checked membership. This migration:
--   1. Adds has_business_role / assert_business_role helpers.
--   2. Tightens RLS write policies (direct client writes):
--        owner/admin/manager ....... operate the business (sales,
--                                    inventory, purchases, invoices,
--                                    expenses, customers, suppliers)
--        + cashier ................. also record sales & payments
--        viewer .................... read-only (SELECT policies unchanged)
--      Business profile updates: owner/admin only.
--   3. Replaces the write RPCs so their internal assert checks the role
--      too (RPCs are SECURITY DEFINER, so RLS alone would not gate them).
--      Function bodies are otherwise byte-identical to
--      20261213120000_bizpilot_backend_contract.sql.
--
-- materialize_recurring_expenses intentionally keeps membership-level
-- access: any member opening Expenses may post manager-created schedules.
-- Team invites/role changes happen in the server-only /api/team route
-- (service-role key); they bypass RLS safely after API-side role checks.
-- Idempotent: safe to re-run.

-- ---------------------------------------------------------------------------
-- 1. Role helpers
-- ---------------------------------------------------------------------------

create or replace function public.has_business_role(
  p_business_id uuid,
  p_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.business_members
    where business_id = p_business_id
      and user_id = auth.uid()
      and role = any (p_roles)
  );
$$;

create or replace function public.assert_business_role(
  p_business_id uuid,
  p_roles text[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in required';
  end if;

  if not public.has_business_role(p_business_id, p_roles) then
    raise exception 'This action requires a different role in this business';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. RLS write policies (SELECT policies stay membership-based)
-- ---------------------------------------------------------------------------

-- NOTE: businesses UPDATE stays owner-only via the foundation policy
-- "owners can update business". No businesses policy is created here:
-- a permissive owner/admin policy alongside it would widen access
-- beyond the preserved hosted restriction.

-- Catalogue & parties: owner/admin/manager.
drop policy if exists "members can manage products" on public.products;
create policy "members can manage products"
  on public.products for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

drop policy if exists "members can manage customers" on public.customers;
create policy "members can manage customers"
  on public.customers for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

drop policy if exists "members can manage suppliers" on public.suppliers;
create policy "members can manage suppliers"
  on public.suppliers for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

-- Sales & payments: + cashier (counter work).
drop policy if exists "members can manage sales" on public.sales;
create policy "members can manage sales"
  on public.sales for all
  using (public.has_business_role(business_id, array['owner','admin','manager','cashier']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager','cashier']::text[]));

drop policy if exists "members can manage sale items" on public.sale_items;
create policy "members can manage sale items"
  on public.sale_items for all
  using (public.has_business_role(business_id, array['owner','admin','manager','cashier']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager','cashier']::text[]));

drop policy if exists "members can manage customer payments" on public.customer_payments;
create policy "members can manage customer payments"
  on public.customer_payments for all
  using (public.has_business_role(business_id, array['owner','admin','manager','cashier']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager','cashier']::text[]));

-- Money out & stock administration: owner/admin/manager.
drop policy if exists "members can manage stock movements" on public.stock_movements;
create policy "members can manage stock movements"
  on public.stock_movements for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

drop policy if exists "members can manage expenses" on public.expenses;
create policy "members can manage expenses"
  on public.expenses for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

drop policy if exists "members can manage recurring expenses" on public.recurring_expenses;
create policy "members can manage recurring expenses"
  on public.recurring_expenses for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

-- Invoices: owner/admin/manager; payments also cashier.
drop policy if exists "members can manage invoices" on public.invoices;
create policy "members can manage invoices"
  on public.invoices for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

drop policy if exists "members can manage invoice items" on public.invoice_items;
create policy "members can manage invoice items"
  on public.invoice_items for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

drop policy if exists "members can manage invoice payments" on public.invoice_payments;
create policy "members can manage invoice payments"
  on public.invoice_payments for all
  using (public.has_business_role(business_id, array['owner','admin','manager','cashier']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager','cashier']::text[]));

-- Purchasing: owner/admin/manager.
drop policy if exists "members can manage purchases" on public.purchases;
create policy "members can manage purchases"
  on public.purchases for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

drop policy if exists "members can manage purchase items" on public.purchase_items;
create policy "members can manage purchase items"
  on public.purchase_items for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

drop policy if exists "members can manage supplier payments" on public.supplier_payments;
create policy "members can manage supplier payments"
  on public.supplier_payments for all
  using (public.has_business_role(business_id, array['owner','admin','manager']::text[]))
  with check (public.has_business_role(business_id, array['owner','admin','manager']::text[]));

-- ---------------------------------------------------------------------------
-- 3. RPCs with role assertions (bodies copied from the backend contract,
--    only the assert line changes)
-- ---------------------------------------------------------------------------

create or replace function public.record_inventory_sale(
  p_business_id uuid,
  p_items jsonb,
  p_customer_id uuid,
  p_discount_minor bigint,
  p_tax_minor bigint,
  p_amount_paid_minor bigint,
  p_payment_method text,
  p_notes text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty numeric;
  v_unit_price bigint;
  v_line bigint;
  v_subtotal bigint := 0;
  v_discount bigint := coalesce(p_discount_minor, 0);
  v_tax bigint := coalesce(p_tax_minor, 0);
  v_paid bigint := coalesce(p_amount_paid_minor, 0);
  v_total bigint;
  v_currency public.currency_code;
  v_sale_number text;
  v_sale_id uuid;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager','cashier']::text[]);

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'A sale must contain at least one item';
  end if;
  if v_discount < 0 or v_tax < 0 or v_paid < 0 then
    raise exception 'Discount, tax and amount paid cannot be negative';
  end if;

  if p_customer_id is not null and not exists (
    select 1 from public.customers c
    where c.id = p_customer_id and c.business_id = p_business_id
  ) then
    raise exception 'Customer not found in this business';
  end if;

  v_sale_number := 'S-' || to_char(now(), 'YYYYMMDD') || '-'
    || lpad(nextval('public.sale_number_seq')::text, 6, '0');

  -- Pass 1: validate every line and lock the product rows so stock
  -- cannot change between the check and the decrement below.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;

    if v_qty is null or v_qty <= 0 then
      raise exception 'Each sale item quantity must be greater than zero';
    end if;
    if v_unit_price is null or v_unit_price < 0 then
      raise exception 'Each sale item price cannot be negative';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and business_id = p_business_id
    for update;

    if not found then
      raise exception 'Product not found in this business';
    end if;

    if v_currency is null then
      v_currency := v_product.currency;
    elsif v_currency <> v_product.currency then
      raise exception 'All items in a sale must use the same currency';
    end if;

    if v_product.quantity_on_hand < v_qty then
      raise exception 'Insufficient stock for %', v_product.name;
    end if;

    v_subtotal := v_subtotal + round(v_qty * v_unit_price)::bigint;
  end loop;

  if v_discount > v_subtotal then
    raise exception 'Discount cannot exceed the subtotal';
  end if;

  v_total := v_subtotal - v_discount + v_tax;
  if v_paid > v_total then
    v_paid := v_total; -- client caps too; never record overpayment as paid
  end if;

  insert into public.sales (
    business_id, customer_id, sale_number, sold_at, currency,
    subtotal_minor, discount_minor, tax_minor, total_minor,
    payment_method, amount_paid_minor, notes, created_by
  ) values (
    p_business_id, p_customer_id, v_sale_number, now(), v_currency,
    v_subtotal, v_discount, v_tax, v_total,
    public.safe_payment_method(p_payment_method), v_paid, p_notes, auth.uid()
  )
  returning id into v_sale_id;

  -- Pass 2: decrement stock, record movements and snapshot line costs.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;
    v_line := round(v_qty * v_unit_price)::bigint;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and business_id = p_business_id
    for update;

    update public.products
    set quantity_on_hand = quantity_on_hand - v_qty
    where id = v_product.id;

    insert into public.stock_movements (
      business_id, product_id, movement_type, quantity_delta, reference, created_by
    ) values (
      p_business_id, v_product.id, 'sale', -v_qty, v_sale_number, auth.uid()
    );

    insert into public.sale_items (
      business_id, sale_id, product_id, description, quantity,
      unit_price_minor, line_total_minor, currency, cost_price_minor
    ) values (
      p_business_id, v_sale_id, v_product.id, v_product.name, v_qty,
      v_unit_price, v_line, v_currency, v_product.cost_price_minor
    );
  end loop;

  return v_sale_id;
end
$$;

create or replace function public.record_customer_payment(
  p_business_id uuid,
  p_sale_id uuid,
  p_amount_minor bigint,
  p_payment_method text,
  p_notes text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_sale public.sales%rowtype;
  v_existing bigint;
  v_balance bigint;
  v_payment_id uuid;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager','cashier']::text[]);

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;

  select * into v_sale
  from public.sales
  where id = p_sale_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Sale not found in this business';
  end if;

  select coalesce(sum(amount_minor), 0) into v_existing
  from public.customer_payments
  where sale_id = p_sale_id and business_id = p_business_id;

  -- Client balance: total - amount_paid_minor (initial payment)
  -- - SUM(customer_payments). We must NOT also bump amount_paid_minor.
  v_balance := v_sale.total_minor - v_sale.amount_paid_minor - v_existing;

  if p_amount_minor > v_balance then
    raise exception 'Payment exceeds the outstanding balance';
  end if;

  insert into public.customer_payments (
    business_id, sale_id, amount_minor, payment_method, notes, received_at, created_by
  ) values (
    p_business_id, p_sale_id, p_amount_minor,
    public.safe_payment_method(p_payment_method), p_notes, now(), auth.uid()
  )
  returning id into v_payment_id;

  return v_payment_id;
end
$$;

create or replace function public.assign_sale_customer(
  p_business_id uuid,
  p_sale_id uuid,
  p_customer_id uuid
)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager','cashier']::text[]);

  if not exists (
    select 1 from public.sales
    where id = p_sale_id and business_id = p_business_id
  ) then
    raise exception 'Sale not found in this business';
  end if;

  if not exists (
    select 1 from public.customers
    where id = p_customer_id and business_id = p_business_id
  ) then
    raise exception 'Customer not found in this business';
  end if;

  update public.sales
  set customer_id = p_customer_id
  where id = p_sale_id and business_id = p_business_id;
end
$$;

create or replace function public.create_inventory_product(
  p_business_id uuid,
  p_name text,
  p_sku text,
  p_description text,
  p_unit text,
  p_sale_price_minor bigint,
  p_cost_price_minor bigint,
  p_currency text,
  p_quantity numeric,
  p_reorder_level numeric
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_currency public.currency_code;
  v_product_id uuid;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager']::text[]);

  if coalesce(p_name, '') = '' then
    raise exception 'Product name is required';
  end if;
  if coalesce(p_sale_price_minor, 0) < 0 or coalesce(p_cost_price_minor, 0) < 0 then
    raise exception 'Product prices cannot be negative';
  end if;
  if coalesce(p_quantity, 0) < 0 or coalesce(p_reorder_level, 0) < 0 then
    raise exception 'Quantity and reorder level cannot be negative';
  end if;

  if p_currency is null or p_currency = '' then
    select base_currency into v_currency
    from public.businesses where id = p_business_id;
  else
    v_currency := p_currency::public.currency_code;
  end if;

  insert into public.products (
    business_id, sku, name, description, unit,
    sale_price_minor, cost_price_minor, currency,
    quantity_on_hand, reorder_level
  ) values (
    p_business_id, p_sku, p_name, p_description, coalesce(p_unit, 'piece'),
    coalesce(p_sale_price_minor, 0), coalesce(p_cost_price_minor, 0), v_currency,
    coalesce(p_quantity, 0), coalesce(p_reorder_level, 0)
  )
  returning id into v_product_id;

  if coalesce(p_quantity, 0) > 0 then
    insert into public.stock_movements (
      business_id, product_id, movement_type, quantity_delta, notes, created_by
    ) values (
      p_business_id, v_product_id, 'opening', p_quantity, 'Opening stock', auth.uid()
    );
  end if;

  return v_product_id;
end
$$;

create or replace function public.update_inventory_product_details(
  p_business_id uuid,
  p_product_id uuid,
  p_sku text,
  p_sale_price_minor bigint,
  p_cost_price_minor bigint
)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager']::text[]);

  if coalesce(p_sale_price_minor, 0) < 0 or coalesce(p_cost_price_minor, 0) < 0 then
    raise exception 'Product prices cannot be negative';
  end if;

  if not exists (
    select 1 from public.products
    where id = p_product_id and business_id = p_business_id
  ) then
    raise exception 'Product not found in this business';
  end if;

  update public.products
  set sku = p_sku,
      sale_price_minor = coalesce(p_sale_price_minor, 0),
      cost_price_minor = coalesce(p_cost_price_minor, 0)
  where id = p_product_id and business_id = p_business_id;
end
$$;

create or replace function public.update_inventory_product_levels(
  p_business_id uuid,
  p_product_id uuid,
  p_quantity numeric,
  p_reorder_level numeric,
  p_target_stock_level numeric,
  p_notes text
)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_product public.products%rowtype;
  v_delta numeric;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager']::text[]);

  if coalesce(p_quantity, 0) < 0 or coalesce(p_reorder_level, 0) < 0
     or coalesce(p_target_stock_level, 0) < 0 then
    raise exception 'Quantities cannot be negative';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Product not found in this business';
  end if;

  v_delta := coalesce(p_quantity, 0) - v_product.quantity_on_hand;

  update public.products
  set quantity_on_hand = coalesce(p_quantity, 0),
      reorder_level = coalesce(p_reorder_level, 0),
      target_stock_level = coalesce(p_target_stock_level, 0)
  where id = v_product.id;

  if v_delta <> 0 then
    insert into public.stock_movements (
      business_id, product_id, movement_type, quantity_delta, notes, created_by
    ) values (
      p_business_id, v_product.id, 'adjustment', v_delta,
      coalesce(p_notes, 'Manual inventory update'), auth.uid()
    );
  end if;
end
$$;

create or replace function public.adjust_inventory_stock(
  p_business_id uuid,
  p_product_id uuid,
  p_direction text,
  p_quantity numeric,
  p_notes text,
  p_reference text
)
returns numeric
language plpgsql security definer set search_path = public
as $$
declare
  v_product public.products%rowtype;
  v_delta numeric;
  v_new_qty numeric;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager']::text[]);

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Adjustment quantity must be greater than zero';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Product not found in this business';
  end if;

  v_delta := case p_direction
    when 'increase' then p_quantity
    when 'decrease' then -p_quantity
    else null
  end;

  if v_delta is null then
    raise exception 'Direction must be increase or decrease';
  end if;

  v_new_qty := v_product.quantity_on_hand + v_delta;

  if v_new_qty < 0 then
    raise exception 'Insufficient stock for %', v_product.name;
  end if;

  update public.products
  set quantity_on_hand = v_new_qty
  where id = v_product.id;

  insert into public.stock_movements (
    business_id, product_id, movement_type, quantity_delta, reference, notes, created_by
  ) values (
    p_business_id, v_product.id, 'adjustment', v_delta, p_reference, p_notes, auth.uid()
  );

  return v_new_qty;
end
$$;

create or replace function public.record_inventory_purchase(
  p_business_id uuid,
  p_supplier_id uuid,
  p_items jsonb,
  p_amount_paid_minor bigint,
  p_payment_method text,
  p_notes text
)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty numeric;
  v_unit_cost bigint;
  v_total bigint := 0;
  v_paid bigint := coalesce(p_amount_paid_minor, 0);
  v_currency public.currency_code;
  v_purchase_number text;
  v_purchase_id uuid;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager']::text[]);

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'A purchase must contain at least one item';
  end if;
  if v_paid < 0 then
    raise exception 'Amount paid cannot be negative';
  end if;

  if not exists (
    select 1 from public.suppliers
    where id = p_supplier_id and business_id = p_business_id
  ) then
    raise exception 'Supplier not found in this business';
  end if;

  select base_currency into v_currency
  from public.businesses where id = p_business_id;

  -- Pass 1: validate + lock products, compute total.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_cost := (v_item->>'unit_cost_minor')::bigint;

    if v_qty is null or v_qty <= 0 then
      raise exception 'Each purchase item quantity must be greater than zero';
    end if;
    if v_unit_cost is null or v_unit_cost < 0 then
      raise exception 'Each purchase item cost cannot be negative';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and business_id = p_business_id
    for update;

    if not found then
      raise exception 'Product not found in this business';
    end if;

    if v_product.currency <> v_currency then
      raise exception 'Product % is priced in %, purchases use the business currency %',
        v_product.name, v_product.currency, v_currency;
    end if;

    v_total := v_total + round(v_qty * v_unit_cost)::bigint;
  end loop;

  if v_paid > v_total then
    v_paid := v_total;
  end if;

  v_purchase_number := 'P-' || to_char(now(), 'YYYYMMDD') || '-'
    || lpad(nextval('public.purchase_number_seq')::text, 6, '0');

  insert into public.purchases (
    business_id, supplier_id, purchase_number, purchased_at, currency,
    total_minor, amount_paid_minor, notes, created_by
  ) values (
    p_business_id, p_supplier_id, v_purchase_number, now(), v_currency,
    v_total, v_paid, p_notes, auth.uid()
  )
  returning id into v_purchase_id;

  -- Pass 2: stock in, movements, item rows.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_cost := (v_item->>'unit_cost_minor')::bigint;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid and business_id = p_business_id
    for update;

    update public.products
    set quantity_on_hand = quantity_on_hand + v_qty,
        cost_price_minor = v_unit_cost
    where id = v_product.id;

    insert into public.stock_movements (
      business_id, product_id, movement_type, quantity_delta, reference, notes, created_by
    ) values (
      p_business_id, v_product.id, 'purchase', v_qty, v_purchase_number, p_notes, auth.uid()
    );

    insert into public.purchase_items (
      business_id, purchase_id, product_id, description, quantity,
      unit_cost_minor, line_total_minor, currency
    ) values (
      p_business_id, v_purchase_id, v_product.id, v_product.name, v_qty,
      v_unit_cost, round(v_qty * v_unit_cost)::bigint, v_currency
    );
  end loop;

  if v_paid > 0 then
    insert into public.supplier_payments (
      business_id, purchase_id, amount_minor, payment_method, notes, paid_at, created_by
    ) values (
      p_business_id, v_purchase_id, v_paid,
      public.safe_payment_method(p_payment_method), p_notes, now(), auth.uid()
    );
  end if;

  return v_purchase_number;
end
$$;

create or replace function public.record_supplier_payment(
  p_business_id uuid,
  p_purchase_id uuid,
  p_amount_minor bigint,
  p_payment_method text,
  p_notes text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_purchase public.purchases%rowtype;
  v_balance bigint;
  v_payment_id uuid;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager']::text[]);

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;

  select * into v_purchase
  from public.purchases
  where id = p_purchase_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Purchase not found in this business';
  end if;

  v_balance := v_purchase.total_minor - v_purchase.amount_paid_minor;

  if p_amount_minor > v_balance then
    raise exception 'Payment exceeds the outstanding balance';
  end if;

  insert into public.supplier_payments (
    business_id, purchase_id, amount_minor, payment_method, notes, paid_at, created_by
  ) values (
    p_business_id, p_purchase_id, p_amount_minor,
    public.safe_payment_method(p_payment_method), p_notes, now(), auth.uid()
  )
  returning id into v_payment_id;

  update public.purchases
  set amount_paid_minor = amount_paid_minor + p_amount_minor
  where id = v_purchase.id;

  return v_payment_id;
end
$$;

create or replace function public.create_invoice(
  p_business_id uuid,
  p_customer_id uuid,
  p_invoice_number text,
  p_issued_at date,
  p_due_at date,
  p_currency text,
  p_tax_minor bigint,
  p_notes text,
  p_items jsonb
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_item jsonb;
  v_qty numeric;
  v_unit_price bigint;
  v_subtotal bigint := 0;
  v_invoice_id uuid;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager']::text[]);

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'An invoice must contain at least one item';
  end if;

  if p_customer_id is not null and not exists (
    select 1 from public.customers
    where id = p_customer_id and business_id = p_business_id
  ) then
    raise exception 'Customer not found in this business';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;
    if v_qty is null or v_qty <= 0 or v_unit_price is null or v_unit_price < 0 then
      raise exception 'Check item quantities and prices';
    end if;
    v_subtotal := v_subtotal + round(v_qty * v_unit_price)::bigint;
  end loop;

  insert into public.invoices (
    business_id, customer_id, invoice_number, status, issued_at, due_at,
    currency, subtotal_minor, tax_minor, total_minor, amount_paid_minor, notes
  ) values (
    p_business_id, p_customer_id, p_invoice_number, 'draft',
    coalesce(p_issued_at, current_date), p_due_at,
    coalesce(nullif(p_currency, ''), 'KES')::public.currency_code,
    v_subtotal, coalesce(p_tax_minor, 0),
    v_subtotal + coalesce(p_tax_minor, 0), 0, p_notes
  )
  returning id into v_invoice_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;

    insert into public.invoice_items (
      business_id, invoice_id, product_id, description, quantity,
      unit_price_minor, line_total_minor
    ) values (
      p_business_id,
      v_invoice_id,
      nullif(v_item->>'product_id', '')::uuid,
      coalesce(v_item->>'description', ''),
      v_qty,
      v_unit_price,
      round(v_qty * v_unit_price)::bigint
    );
  end loop;

  return v_invoice_id;
end
$$;

create or replace function public.update_draft_invoice(
  p_business_id uuid,
  p_invoice_id uuid,
  p_customer_id uuid,
  p_issued_at date,
  p_due_at date,
  p_currency text,
  p_subtotal_minor bigint,
  p_tax_minor bigint,
  p_total_minor bigint,
  p_notes text,
  p_items jsonb
)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_invoice public.invoices%rowtype;
  v_item jsonb;
  v_qty numeric;
  v_unit_price bigint;
  v_subtotal bigint := 0;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager']::text[]);

  select * into v_invoice
  from public.invoices
  where id = p_invoice_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Invoice not found in this business';
  end if;

  if v_invoice.status <> 'draft' then
    raise exception 'Only draft invoices can be edited';
  end if;

  if v_invoice.amount_paid_minor <> 0 then
    raise exception 'An invoice with payments cannot be edited';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'An invoice must contain at least one item';
  end if;

  if p_customer_id is not null and not exists (
    select 1 from public.customers
    where id = p_customer_id and business_id = p_business_id
  ) then
    raise exception 'Customer not found in this business';
  end if;

  -- Recompute the subtotal from the lines so header and items cannot drift.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;
    if v_qty is null or v_qty <= 0 or v_unit_price is null or v_unit_price < 0 then
      raise exception 'Check item quantities and prices';
    end if;
    v_subtotal := v_subtotal + round(v_qty * v_unit_price)::bigint;
  end loop;

  delete from public.invoice_items where invoice_id = p_invoice_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price_minor')::bigint;

    insert into public.invoice_items (
      business_id, invoice_id, product_id, description, quantity,
      unit_price_minor, line_total_minor
    ) values (
      p_business_id,
      p_invoice_id,
      nullif(v_item->>'product_id', '')::uuid,
      coalesce(v_item->>'description', ''),
      v_qty,
      v_unit_price,
      round(v_qty * v_unit_price)::bigint
    );
  end loop;

  update public.invoices
  set customer_id = p_customer_id,
      issued_at = coalesce(p_issued_at, issued_at),
      due_at = p_due_at,
      currency = coalesce(nullif(p_currency, ''), currency::text)::public.currency_code,
      subtotal_minor = v_subtotal,
      tax_minor = coalesce(p_tax_minor, 0),
      total_minor = v_subtotal + coalesce(p_tax_minor, 0),
      notes = p_notes,
      amount_paid_minor = 0
  where id = p_invoice_id;
end
$$;

create or replace function public.record_invoice_payment(
  p_business_id uuid,
  p_invoice_id uuid,
  p_amount_minor bigint,
  p_payment_date date,
  p_payment_method text,
  p_reference text,
  p_notes text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_invoice public.invoices%rowtype;
  v_balance bigint;
  v_new_paid bigint;
  v_payment_id uuid;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager','cashier']::text[]);

  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;

  select * into v_invoice
  from public.invoices
  where id = p_invoice_id and business_id = p_business_id
  for update;

  if not found then
    raise exception 'Invoice not found in this business';
  end if;

  if v_invoice.status = 'void' then
    raise exception 'A void invoice cannot receive payments';
  end if;

  v_balance := v_invoice.total_minor - v_invoice.amount_paid_minor;

  if p_amount_minor > v_balance then
    raise exception 'Payment exceeds the outstanding balance';
  end if;

  insert into public.invoice_payments (
    business_id, invoice_id, amount_minor, currency, payment_date,
    payment_method, reference, notes, created_by
  ) values (
    p_business_id, p_invoice_id, p_amount_minor, v_invoice.currency,
    coalesce(p_payment_date, current_date),
    public.safe_payment_method(p_payment_method), p_reference, p_notes, auth.uid()
  )
  returning id into v_payment_id;

  v_new_paid := v_invoice.amount_paid_minor + p_amount_minor;

  update public.invoices
  set amount_paid_minor = v_new_paid,
      status = case
        when v_new_paid >= total_minor then 'paid'::public.document_status
        else 'partially_paid'::public.document_status
      end
  where id = v_invoice.id;

  return v_payment_id;
end
$$;

create or replace function public.update_invoice_status(
  p_business_id uuid,
  p_invoice_id uuid,
  p_new_status text
)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_status public.document_status;
begin
  perform public.assert_business_role(p_business_id, array['owner','admin','manager']::text[]);

  begin
    v_status := p_new_status::public.document_status;
  exception when others then
    raise exception 'Invalid invoice status: %', p_new_status;
  end;

  if not exists (
    select 1 from public.invoices
    where id = p_invoice_id and business_id = p_business_id and status <> 'void'
  ) then
    raise exception 'Invoice not found in this business (or already void)';
  end if;

  update public.invoices
  set status = v_status
  where id = p_invoice_id and business_id = p_business_id;
end
$$;

