-- Adiciona a coluna "Valor pago" às despesas.
-- Numérica e opcional (pode ficar vazia). Não altera nem remove a coluna "notes".
ALTER TABLE public.finance_expenses
  ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(12,2);

COMMENT ON COLUMN public.finance_expenses.paid_amount IS
  'Valor efetivamente pago. Quando preenchido, a despesa é marcada como paga pelo app.';
