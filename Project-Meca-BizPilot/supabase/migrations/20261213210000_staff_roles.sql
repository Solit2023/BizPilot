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
