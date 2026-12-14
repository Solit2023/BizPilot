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
