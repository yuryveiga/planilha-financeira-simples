import { supabase } from "@/integrations/supabase/client";
import { initialFinanceSeed } from "@/lib/finance-seed";
import type {
  FinanceExpense,
  FinanceExpenseInsert,
  FinanceExpenseUpdate,
  FinanceIncome,
  FinanceIncomeInsert,
  FinanceIncomeUpdate,
  FinanceMonth,
  FinanceMonthInsert,
  FinanceMonthUpdate,
} from "@/lib/finance-utils";

export async function signInAnonymouslyIfNeeded() {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session?.user) {
    return session.user;
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    throw new Error("Não foi possível iniciar a sessão.");
  }

  return data.user;
}

export async function ensureSeedData(userId: string) {
  const { data: existingMonths, error: fetchError } = await supabase
    .from("finance_months")
    .select("period")
    .eq("user_id", userId);

  if (fetchError) {
    throw fetchError;
  }

  const existingPeriods = new Set(existingMonths?.map((m) => m.period) || []);

  for (const month of initialFinanceSeed) {
    if (existingPeriods.has(month.period)) {
      continue;
    }

    const monthPayload: FinanceMonthInsert = {
      user_id: userId,
      period: month.period,
      notes: month.sheet,
    };

    const { data: createdMonth, error: monthError } = await supabase
      .from("finance_months")
      .insert(monthPayload)
      .select("id")
      .single();

    if (monthError) {
      throw monthError;
    }

    const expenses: FinanceExpenseInsert[] = month.expenses.map((expense) => ({
      user_id: userId,
      month_id: createdMonth.id,
      description: expense.description,
      amount: expense.amount,
      due_date: expense.due_date,
      paid: expense.paid,
      notes: expense.notes,
      sort_order: expense.sort_order,
    }));

    const incomes: FinanceIncomeInsert[] = month.incomes.map((income) => ({
      user_id: userId,
      month_id: createdMonth.id,
      description: income.description,
      amount: income.amount,
      entry_date: income.entry_date,
      received: income.received,
      notes: income.notes,
      sort_order: income.sort_order,
    }));

    if (expenses.length > 0) {
      const { error: expenseError } = await supabase.from("finance_expenses").insert(expenses);
      if (expenseError) {
        throw expenseError;
      }
    }

    if (incomes.length > 0) {
      const { error: incomeError } = await supabase.from("finance_incomes").insert(incomes);
      if (incomeError) {
        throw incomeError;
      }
    }
  }
}

export async function fetchFinanceMonths(userId: string) {
  const { data, error } = await supabase
    .from("finance_months")
    .select("*")
    .eq("user_id", userId)
    .order("period", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as FinanceMonth[];
}

export async function createFinanceMonth(payload: FinanceMonthInsert) {
  const { data, error } = await supabase
    .from("finance_months")
    .insert(payload)
    .select("*")
    .single();
  if (error) {
    throw error;
  }
  return data as FinanceMonth;
}

export async function updateFinanceMonth(id: string, payload: FinanceMonthUpdate) {
  const { data, error } = await supabase
    .from("finance_months")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();
  if (error) {
    throw error;
  }
  return data as FinanceMonth;
}

export async function fetchExpenses(monthId: string) {
  const { data, error } = await supabase
    .from("finance_expenses")
    .select("*")
    .eq("month_id", monthId)
    .order("sort_order", { ascending: true });
  if (error) {
    throw error;
  }
  return (data ?? []) as FinanceExpense[];
}

export async function fetchIncomes(monthId: string) {
  const { data, error } = await supabase
    .from("finance_incomes")
    .select("*")
    .eq("month_id", monthId)
    .order("sort_order", { ascending: true });
  if (error) {
    throw error;
  }
  return (data ?? []) as FinanceIncome[];
}

export async function createExpense(payload: FinanceExpenseInsert) {
  const { data, error } = await supabase
    .from("finance_expenses")
    .insert(payload)
    .select("*")
    .single();
  if (error) {
    throw error;
  }
  return data as FinanceExpense;
}

export async function createExpenses(payloads: FinanceExpenseInsert[]) {
  const { data, error } = await supabase.from("finance_expenses").insert(payloads).select("*");
  if (error) {
    throw error;
  }
  return (data ?? []) as FinanceExpense[];
}

export async function updateExpense(id: string, payload: FinanceExpenseUpdate) {
  const { data, error } = await supabase
    .from("finance_expenses")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();
  if (error) {
    throw error;
  }
  return data as FinanceExpense;
}

export async function deleteExpense(id: string) {
  const { error } = await supabase.from("finance_expenses").delete().eq("id", id);
  if (error) {
    throw error;
  }
}

export async function createIncome(payload: FinanceIncomeInsert) {
  const { data, error } = await supabase
    .from("finance_incomes")
    .insert(payload)
    .select("*")
    .single();
  if (error) {
    throw error;
  }
  return data as FinanceIncome;
}

export async function createIncomes(payloads: FinanceIncomeInsert[]) {
  const { data, error } = await supabase.from("finance_incomes").insert(payloads).select("*");
  if (error) {
    throw error;
  }
  return (data ?? []) as FinanceIncome[];
}

export async function updateIncome(id: string, payload: FinanceIncomeUpdate) {
  const { data, error } = await supabase
    .from("finance_incomes")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();
  if (error) {
    throw error;
  }
  return data as FinanceIncome;
}

export async function deleteIncome(id: string) {
  const { error } = await supabase.from("finance_incomes").delete().eq("id", id);
  if (error) {
    throw error;
  }
}
