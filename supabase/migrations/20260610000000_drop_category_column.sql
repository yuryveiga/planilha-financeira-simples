-- Remove category column from finance_expenses and finance_incomes
ALTER TABLE public.finance_expenses DROP COLUMN IF EXISTS category;
ALTER TABLE public.finance_incomes DROP COLUMN IF EXISTS category;
