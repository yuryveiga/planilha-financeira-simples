import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createExpense,
  createFinanceMonth,
  createIncome,
  deleteExpense,
  deleteIncome,
  fetchExpenses,
  fetchFinanceMonths,
  fetchIncomes,
  signInAnonymouslyIfNeeded,
  updateExpense,
  updateFinanceMonth,
  updateIncome,
  createExpenses,
  createIncomes,
} from "@/lib/finance-client";
import {
  FinanceExpenseUpdate,
  FinanceIncomeUpdate,
  FinanceMonthUpdate,
  sanitizeNotes,
} from "@/lib/finance-utils";
import { supabase } from "@/integrations/supabase/client";

export function useFinance() {
  const queryClient = useQueryClient();
  const isBrowser = typeof window !== "undefined";

  // 1. Auth & Session — only runs on the client to prevent SSR failures on Cloudflare Workers
  const { data: user, isLoading: isAuthLoading } = useQuery({
    queryKey: ["auth-user"],
    queryFn: signInAnonymouslyIfNeeded,
    staleTime: Infinity,
    enabled: isBrowser,
  });

  const userId = user?.id;

  // 2. Fetch Months
  const { data: months = [], isLoading: isMonthsLoading } = useQuery({
    queryKey: ["finance-months", userId],
    queryFn: () => fetchFinanceMonths(userId!),
    enabled: !!userId,
  });

  // 3. Current Month Context (State managed outside or via URL/Search Params)
  // For simplicity in refactor, we'll keep the selectedPeriod logic in the component
  // but provide helpers here.

  // 4. Fetch Entries
  const useMonthEntries = (monthId: string | undefined) => {
    return useQuery({
      queryKey: ["finance-entries", monthId],
      queryFn: async () => {
        const [expenses, incomes] = await Promise.all([
          fetchExpenses(monthId!),
          fetchIncomes(monthId!),
        ]);
        return { expenses, incomes };
      },
      enabled: !!monthId,
    });
  };

  // 5. Mutations
  const createMonthMutation = useMutation({
    mutationFn: createFinanceMonth,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["finance-months"] }),
  });

  const updateMonthMutation = useMutation({
    mutationFn: async ({
      id,
      notes,
      monthly_budget,
    }: {
      id: string;
      notes: string;
      monthly_budget: number;
    }) => {
      const { error } = await supabase
        .from("finance_months")
        .update({
          notes: sanitizeNotes(notes),
          monthly_budget,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id, notes, monthly_budget }) => {
      await queryClient.cancelQueries({ queryKey: ["finance-months", userId] });
      const prev = queryClient.getQueryData<any[]>(["finance-months", userId]);
      queryClient.setQueryData<any[]>(["finance-months", userId], (old) =>
        old
          ? old.map((m) =>
              m.id === id ? { ...m, notes: sanitizeNotes(notes), monthly_budget } : m,
            )
          : old,
      );
      return { prev };
    },
    onError: (_e, _v, ctx: any) => {
      if (ctx?.prev) queryClient.setQueryData(["finance-months", userId], ctx.prev);
    },
  });

  const createExpenseMutation = useMutation({
    mutationFn: createExpense,
    onSuccess: (_, variables) =>
      queryClient.invalidateQueries({ queryKey: ["finance-entries", variables.month_id] }),
  });

  const updateExpenseMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; monthId: string; payload: FinanceExpenseUpdate }) =>
      updateExpense(id, payload),
    onMutate: async ({ id, monthId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ["finance-entries", monthId] });
      const prev = queryClient.getQueryData<any>(["finance-entries", monthId]);
      queryClient.setQueryData<any>(["finance-entries", monthId], (old: any) =>
        old
          ? {
              ...old,
              expenses: old.expenses.map((e: any) => (e.id === id ? { ...e, ...payload } : e)),
            }
          : old,
      );
      return { prev };
    },
    onError: (_e, vars, ctx: any) => {
      if (ctx?.prev) queryClient.setQueryData(["finance-entries", vars.monthId], ctx.prev);
    },
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: ({ id }: { id: string; monthId: string }) => deleteExpense(id),
    onSuccess: (_, variables) =>
      queryClient.invalidateQueries({ queryKey: ["finance-entries", variables.monthId] }),
  });

  const createIncomeMutation = useMutation({
    mutationFn: createIncome,
    onSuccess: (_, variables) =>
      queryClient.invalidateQueries({ queryKey: ["finance-entries", variables.month_id] }),
  });

  const updateIncomeMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; monthId: string; payload: FinanceIncomeUpdate }) =>
      updateIncome(id, payload),
    onMutate: async ({ id, monthId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ["finance-entries", monthId] });
      const prev = queryClient.getQueryData<any>(["finance-entries", monthId]);
      queryClient.setQueryData<any>(["finance-entries", monthId], (old: any) =>
        old
          ? {
              ...old,
              incomes: old.incomes.map((i: any) => (i.id === id ? { ...i, ...payload } : i)),
            }
          : old,
      );
      return { prev };
    },
    onError: (_e, vars, ctx: any) => {
      if (ctx?.prev) queryClient.setQueryData(["finance-entries", vars.monthId], ctx.prev);
    },
  });

  const deleteIncomeMutation = useMutation({
    mutationFn: ({ id }: { id: string; monthId: string }) => deleteIncome(id),
    onSuccess: (_, variables) =>
      queryClient.invalidateQueries({ queryKey: ["finance-entries", variables.monthId] }),
  });

  const createExpensesBatchMutation = useMutation({
    mutationFn: createExpenses,
    onSuccess: (_, variables) => {
      if (variables.length > 0) {
        queryClient.invalidateQueries({ queryKey: ["finance-entries", variables[0].month_id] });
      }
    },
  });

  const createIncomesBatchMutation = useMutation({
    mutationFn: createIncomes,
    onSuccess: (_, variables) => {
      if (variables.length > 0) {
        queryClient.invalidateQueries({ queryKey: ["finance-entries", variables[0].month_id] });
      }
    },
  });

  return {
    userId,
    months,
    isLoading: !userId || isAuthLoading || isMonthsLoading,
    useMonthEntries,
    mutations: {
      createMonth: createMonthMutation,
      updateMonth: updateMonthMutation,
      createExpense: createExpenseMutation,
      updateExpense: updateExpenseMutation,
      deleteExpense: deleteExpenseMutation,
      createIncome: createIncomeMutation,
      updateIncome: updateIncomeMutation,
      deleteIncome: deleteIncomeMutation,
      createExpensesBatch: createExpensesBatchMutation,
      createIncomesBatch: createIncomesBatchMutation,
    },
  };
}
