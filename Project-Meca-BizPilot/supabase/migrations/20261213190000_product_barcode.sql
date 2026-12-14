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
