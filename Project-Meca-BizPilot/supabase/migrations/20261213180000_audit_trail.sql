-- BizPilot audit trail.
-- Records event metadata without storing complete row snapshots.
-- Audit failures are best-effort: warnings are raised, but business writes continue.

CREATE OR REPLACE FUNCTION public.audit_log_writer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_business_id uuid;
  v_entity_id uuid;
  v_action text;
  v_old jsonb;
  v_new jsonb;
  v_row jsonb;
  v_changed_fields text[];
BEGIN
  -- Business deletion cannot be retained because audit_logs.business_id
  -- references businesses(id) with ON DELETE CASCADE.
  IF TG_TABLE_NAME = 'businesses' AND TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  IF TG_TABLE_NAME = 'businesses' THEN
    v_business_id := NEW.id;
    v_entity_id := NEW.id;
  ELSE
    IF TG_OP = 'DELETE' THEN
      v_business_id := OLD.business_id;
    ELSE
      v_business_id := NEW.business_id;
    END IF;

    IF TG_TABLE_NAME = 'business_members' THEN
      IF TG_OP = 'DELETE' THEN
        v_entity_id := OLD.user_id;
      ELSE
        v_entity_id := NEW.user_id;
      END IF;
    ELSE
      IF TG_OP = 'DELETE' THEN
        v_entity_id := OLD.id;
      ELSE
        v_entity_id := NEW.id;
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    v_action := 'created';
    v_new := to_jsonb(NEW);
    v_row := v_new;

    SELECT COALESCE(array_agg(k ORDER BY k), ARRAY[]::text[])
    INTO v_changed_fields
    FROM jsonb_object_keys(v_row) AS fields(k)
    WHERE lower(k) <> ALL (ARRAY[
      'email', 'phone', 'mobile', 'address', 'notes',
      'description', 'password', 'password_hash', 'token',
      'secret', 'tax_pin', 'national_id', 'id_number',
      'bank_account', 'account_number', 'contact_person'
    ]);

  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'updated';
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);

    SELECT COALESCE(array_agg(k ORDER BY k), ARRAY[]::text[])
    INTO v_changed_fields
    FROM (
      SELECT key AS k FROM jsonb_object_keys(v_old) AS old_fields(key)
      UNION
      SELECT key AS k FROM jsonb_object_keys(v_new) AS new_fields(key)
    ) AS all_fields
    WHERE (v_old -> k) IS DISTINCT FROM (v_new -> k)
      AND lower(k) <> ALL (ARRAY[
        'email', 'phone', 'mobile', 'address', 'notes',
        'description', 'password', 'password_hash', 'token',
        'secret', 'tax_pin', 'national_id', 'id_number',
        'bank_account', 'account_number', 'contact_person'
      ]);

  ELSE
    v_action := 'deleted';
    v_old := to_jsonb(OLD);
    v_row := v_old;

    SELECT COALESCE(array_agg(k ORDER BY k), ARRAY[]::text[])
    INTO v_changed_fields
    FROM jsonb_object_keys(v_row) AS fields(k)
    WHERE lower(k) <> ALL (ARRAY[
      'email', 'phone', 'mobile', 'address', 'notes',
      'description', 'password', 'password_hash', 'token',
      'secret', 'tax_pin', 'national_id', 'id_number',
      'bank_account', 'account_number', 'contact_person'
    ]);
  END IF;

  BEGIN
    INSERT INTO public.audit_logs (
      business_id,
      actor_id,
      action,
      entity_type,
      entity_id,
      details
    )
    VALUES (
      v_business_id,
      auth.uid(),
      v_action,
      TG_TABLE_NAME,
      v_entity_id,
      jsonb_build_object(
        'changed_fields', to_jsonb(v_changed_fields)
      )
    );

  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'audit_log_writer failed for table %: %',
      TG_TABLE_NAME, SQLERRM;
  END;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$function$;

-- Trigger function is not directly executable by application roles.
REVOKE ALL ON FUNCTION public.audit_log_writer() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.audit_log_writer() FROM anon;
REVOKE ALL ON FUNCTION public.audit_log_writer() FROM authenticated;

CREATE INDEX IF NOT EXISTS idx_audit_logs_business_created
  ON public.audit_logs (business_id, created_at DESC);

-- Sales and money movements
DROP TRIGGER IF EXISTS trg_audit_sales ON public.sales;
CREATE TRIGGER trg_audit_sales
AFTER INSERT OR UPDATE OR DELETE ON public.sales
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

DROP TRIGGER IF EXISTS trg_audit_expenses ON public.expenses;
CREATE TRIGGER trg_audit_expenses
AFTER INSERT OR UPDATE OR DELETE ON public.expenses
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

DROP TRIGGER IF EXISTS trg_audit_stock_movements ON public.stock_movements;
CREATE TRIGGER trg_audit_stock_movements
AFTER INSERT OR UPDATE OR DELETE ON public.stock_movements
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

DROP TRIGGER IF EXISTS trg_audit_customer_payments ON public.customer_payments;
CREATE TRIGGER trg_audit_customer_payments
AFTER INSERT OR UPDATE OR DELETE ON public.customer_payments
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

DROP TRIGGER IF EXISTS trg_audit_invoice_payments ON public.invoice_payments;
CREATE TRIGGER trg_audit_invoice_payments
AFTER INSERT OR UPDATE OR DELETE ON public.invoice_payments
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

DROP TRIGGER IF EXISTS trg_audit_supplier_payments ON public.supplier_payments;
CREATE TRIGGER trg_audit_supplier_payments
AFTER INSERT OR UPDATE OR DELETE ON public.supplier_payments
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

-- Documents and purchasing
DROP TRIGGER IF EXISTS trg_audit_purchases ON public.purchases;
CREATE TRIGGER trg_audit_purchases
AFTER INSERT OR UPDATE OR DELETE ON public.purchases
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

DROP TRIGGER IF EXISTS trg_audit_invoices ON public.invoices;
CREATE TRIGGER trg_audit_invoices
AFTER INSERT OR UPDATE OR DELETE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

-- Catalogue and parties
DROP TRIGGER IF EXISTS trg_audit_products ON public.products;
CREATE TRIGGER trg_audit_products
AFTER INSERT OR UPDATE OR DELETE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

DROP TRIGGER IF EXISTS trg_audit_customers ON public.customers;
CREATE TRIGGER trg_audit_customers
AFTER INSERT OR UPDATE OR DELETE ON public.customers
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

DROP TRIGGER IF EXISTS trg_audit_suppliers ON public.suppliers;
CREATE TRIGGER trg_audit_suppliers
AFTER INSERT OR UPDATE OR DELETE ON public.suppliers
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

-- Workspace: creation and updates only.
DROP TRIGGER IF EXISTS trg_audit_businesses ON public.businesses;
CREATE TRIGGER trg_audit_businesses
AFTER INSERT OR UPDATE ON public.businesses
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

-- Membership administration
DROP TRIGGER IF EXISTS trg_audit_business_members ON public.business_members;
CREATE TRIGGER trg_audit_business_members
AFTER INSERT OR UPDATE OR DELETE ON public.business_members
FOR EACH ROW EXECUTE FUNCTION public.audit_log_writer();

-- Application roles can read but cannot directly modify audit records.
REVOKE ALL ON TABLE public.audit_logs FROM PUBLIC;
REVOKE ALL ON TABLE public.audit_logs FROM anon;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.audit_logs FROM authenticated;

GRANT SELECT ON TABLE public.audit_logs TO authenticated;