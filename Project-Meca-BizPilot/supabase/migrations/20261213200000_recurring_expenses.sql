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
