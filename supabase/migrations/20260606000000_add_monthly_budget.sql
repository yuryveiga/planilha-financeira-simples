-- Add monthly_budget column to finance_months if it does not exist
ALTER TABLE public.finance_months
  ADD COLUMN IF NOT EXISTS monthly_budget NUMERIC(12,2) DEFAULT NULL;
