CREATE TABLE IF NOT EXISTS public.finance_months (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  period DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT finance_months_user_period_unique UNIQUE (user_id, period),
  CONSTRAINT finance_months_period_is_month_start CHECK (period = date_trunc('month', period)::date)
);

CREATE TABLE IF NOT EXISTS public.finance_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  month_id UUID NOT NULL REFERENCES public.finance_months(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  due_date DATE,
  paid BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.finance_incomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  month_id UUID NOT NULL REFERENCES public.finance_months(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  entry_date DATE,
  description TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  received BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS finance_months_user_period_idx ON public.finance_months (user_id, period DESC);
CREATE INDEX IF NOT EXISTS finance_expenses_month_idx ON public.finance_expenses (month_id, sort_order);
CREATE INDEX IF NOT EXISTS finance_expenses_user_idx ON public.finance_expenses (user_id);
CREATE INDEX IF NOT EXISTS finance_incomes_month_idx ON public.finance_incomes (month_id, sort_order);
CREATE INDEX IF NOT EXISTS finance_incomes_user_idx ON public.finance_incomes (user_id);

CREATE OR REPLACE FUNCTION public.set_finance_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_finance_months_updated_at ON public.finance_months;
CREATE TRIGGER set_finance_months_updated_at
BEFORE UPDATE ON public.finance_months
FOR EACH ROW
EXECUTE FUNCTION public.set_finance_updated_at();

DROP TRIGGER IF EXISTS set_finance_expenses_updated_at ON public.finance_expenses;
CREATE TRIGGER set_finance_expenses_updated_at
BEFORE UPDATE ON public.finance_expenses
FOR EACH ROW
EXECUTE FUNCTION public.set_finance_updated_at();

DROP TRIGGER IF EXISTS set_finance_incomes_updated_at ON public.finance_incomes;
CREATE TRIGGER set_finance_incomes_updated_at
BEFORE UPDATE ON public.finance_incomes
FOR EACH ROW
EXECUTE FUNCTION public.set_finance_updated_at();

ALTER TABLE public.finance_months ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_incomes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own finance months" ON public.finance_months;
CREATE POLICY "Users can view own finance months"
ON public.finance_months
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own finance months" ON public.finance_months;
CREATE POLICY "Users can create own finance months"
ON public.finance_months
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own finance months" ON public.finance_months;
CREATE POLICY "Users can update own finance months"
ON public.finance_months
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own finance months" ON public.finance_months;
CREATE POLICY "Users can delete own finance months"
ON public.finance_months
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own finance expenses" ON public.finance_expenses;
CREATE POLICY "Users can view own finance expenses"
ON public.finance_expenses
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own finance expenses" ON public.finance_expenses;
CREATE POLICY "Users can create own finance expenses"
ON public.finance_expenses
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own finance expenses" ON public.finance_expenses;
CREATE POLICY "Users can update own finance expenses"
ON public.finance_expenses
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own finance expenses" ON public.finance_expenses;
CREATE POLICY "Users can delete own finance expenses"
ON public.finance_expenses
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own finance incomes" ON public.finance_incomes;
CREATE POLICY "Users can view own finance incomes"
ON public.finance_incomes
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own finance incomes" ON public.finance_incomes;
CREATE POLICY "Users can create own finance incomes"
ON public.finance_incomes
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own finance incomes" ON public.finance_incomes;
CREATE POLICY "Users can update own finance incomes"
ON public.finance_incomes
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own finance incomes" ON public.finance_incomes;
CREATE POLICY "Users can delete own finance incomes"
ON public.finance_incomes
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);