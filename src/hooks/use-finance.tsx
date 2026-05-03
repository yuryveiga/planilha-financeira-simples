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
  createIncomes
} from "@/lib/finance-client";
import { FinanceExpenseUpdate, FinanceIncomeUpdate, FinanceMonthUpdate, sanitizeNotes } from "@/lib/finance-utils";
import { supabase } from "@/integrations/supabase/client";

export function useFinance() {
  const queryClient = useQueryClient();

  // 1. Auth & Session
  const { data: user, isLoading: isAuthLoading } = useQuery({
    queryKey: ["auth-user"],
    queryFn: signInAnonymouslyIfNeeded,
    staleTime: Infinity,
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
    mutationFn: async ({ id, notes, monthly_budget }: { id: string; notes: string; monthly_budget: number }) => {
      const { error } = await supabase
        .from("finance_months")
        .update({ notes: sanitizeNotes(notes), monthly_budget, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["finance-months"] }),
  });

  const createExpenseMutation = useMutation({
    mutationFn: createExpense,
    onSuccess: (_, variables) => 
      queryClient.invalidateQueries({ queryKey: ["finance-entries", variables.month_id] }),
  });

  const updateExpenseMutation = useMutation({
    mutationFn: ({ id, monthId, payload }: { id: string; monthId: string; payload: FinanceExpenseUpdate }) => 
      updateExpense(id, payload),
    onSuccess: (_, variables) => 
      queryClient.invalidateQueries({ queryKey: ["finance-entries", variables.monthId] }),
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: ({ id, monthId }: { id: string; monthId: string }) => deleteExpense(id),
    onSuccess: (_, variables) => 
      queryClient.invalidateQueries({ queryKey: ["finance-entries", variables.monthId] }),
  });

  const createIncomeMutation = useMutation({
    mutationFn: createIncome,
    onSuccess: (_, variables) => 
      queryClient.invalidateQueries({ queryKey: ["finance-entries", variables.month_id] }),
  });

  const updateIncomeMutation = useMutation({
    mutationFn: ({ id, monthId, payload }: { id: string; monthId: string; payload: FinanceIncomeUpdate }) => 
      updateIncome(id, payload),
    onSuccess: (_, variables) => 
      queryClient.invalidateQueries({ queryKey: ["finance-entries", variables.monthId] }),
  });

  const deleteIncomeMutation = useMutation({
    mutationFn: ({ id, monthId }: { id: string; monthId: string }) => deleteIncome(id),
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
    isLoading: isAuthLoading || isMonthsLoading,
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
    }
  };
}
