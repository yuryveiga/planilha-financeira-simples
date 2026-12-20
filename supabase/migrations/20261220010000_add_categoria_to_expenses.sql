-- Adiciona a coluna opcional "categoria" às despesas.
-- Sem DEFAULT e sem alterar nenhuma linha existente.
ALTER TABLE public.finance_expenses
  ADD COLUMN IF NOT EXISTS categoria TEXT;
