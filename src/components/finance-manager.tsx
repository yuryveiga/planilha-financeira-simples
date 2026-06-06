import { useState, useMemo, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { FinanceHeader } from "./finance/FinanceHeader";
import { FinanceSummary } from "./finance/FinanceSummary";
import { FinanceCharts } from "./finance/FinanceCharts";
import { FinanceTable } from "./finance/FinanceTable";
import { MonthNotes } from "./finance/MonthNotes";
import { useFinance } from "@/hooks/use-finance";
import {
  getExpenseSummary,
  toMonthStart,
  adjustDateToMonth,
  exportToCSV,
} from "@/lib/finance-utils";
import {
  ensureSeedData,
  fetchExpenses,
  fetchIncomes,
  createExpenses,
  createIncomes,
} from "@/lib/finance-client";

export function FinanceManager() {
  const { userId, months, isLoading, useMonthEntries, mutations } = useFinance();
  const [selectedPeriod, setSelectedPeriod] = useState("");

  // Set initial period once months are loaded
  useEffect(() => {
    if (months.length > 0 && !selectedPeriod) {
      setSelectedPeriod(months.at(-1)?.period || "");
    }
  }, [months, selectedPeriod]);

  // Seed data effect
  useEffect(() => {
    if (userId) {
      void ensureSeedData(userId);
    }
  }, [userId]);

  const selectedMonth = useMemo(
    () => months.find((m) => m.period === selectedPeriod) ?? null,
    [months, selectedPeriod],
  );

  const previousMonth = useMemo(() => {
    if (!selectedMonth || months.length <= 1) return null;
    const currentIndex = months.findIndex((m) => m.id === selectedMonth.id);
    return currentIndex > 0 ? months[currentIndex - 1] : null;
  }, [months, selectedMonth]);

  const { data: entries, isLoading: isEntriesLoading } = useMonthEntries(selectedMonth?.id);

  const summary = useMemo(
    () => getExpenseSummary(entries?.expenses || [], entries?.incomes || []),
    [entries],
  );

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const handleMonthChange = async (value: string) => {
    const period = toMonthStart(value);
    const existing = months.find((m) => m.period === period);
    if (existing) {
      setSelectedPeriod(existing.period);
    } else if (userId) {
      const created = await mutations.createMonth.mutateAsync({
        user_id: userId,
        period,
        notes: null,
      });
      setSelectedPeriod(created.period);
    }
  };

  const handleRepeatPreviousExpenses = async () => {
    if (!userId || !selectedMonth || !previousMonth) return;
    const prevExpenses = await fetchExpenses(previousMonth.id);
    const newExpenses = prevExpenses.map((exp, index) => ({
      user_id: userId,
      month_id: selectedMonth.id,
      description: exp.description,
      amount: exp.amount,
      due_date: adjustDateToMonth(exp.due_date, selectedMonth.period),
      paid: false,
      notes: exp.notes,
      sort_order: (entries?.expenses.length || 0) + index,
    }));
    if (newExpenses.length > 0) {
      await mutations.createExpensesBatch.mutateAsync(newExpenses);
    }
  };

  const handleRepeatPreviousIncomes = async () => {
    if (!userId || !selectedMonth || !previousMonth) return;
    const prevIncomes = await fetchIncomes(previousMonth.id);
    const newIncomes = prevIncomes.map((inc, index) => ({
      user_id: userId,
      month_id: selectedMonth.id,
      description: inc.description,
      amount: inc.amount,
      entry_date: adjustDateToMonth(inc.entry_date, selectedMonth.period),
      received: false,
      notes: inc.notes,
      sort_order: (entries?.incomes.length || 0) + index,
    }));
    if (newIncomes.length > 0) {
      await mutations.createIncomesBatch.mutateAsync(newIncomes);
    }
  };

  const handleExport = () => {
    if (!selectedMonth || !entries) return;
    const data = [
      ...entries.expenses.map((e) => ({
        Tipo: "Despesa",
        Descrição: e.description,
        Valor: e.amount,
        Data: e.due_date,
        Pago: e.paid ? "Sim" : "Não",
        Notas: e.notes,
      })),
      ...entries.incomes.map((i) => ({
        Tipo: "Entrada",
        Descrição: i.description,
        Valor: i.amount,
        Data: i.entry_date,
        Recebido: i.received ? "Sim" : "Não",
        Notas: i.notes,
      })),
    ];
    exportToCSV(`financeiro-${selectedPeriod}.csv`, data);
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
        <FinanceHeader
          selectedPeriod={selectedPeriod}
          onMonthChange={handleMonthChange}
          onExport={handleExport}
        />

        <FinanceSummary summary={summary} />

        <FinanceCharts
          expenses={entries?.expenses || []}
          incomes={entries?.incomes || []}
          monthlyBudget={selectedMonth?.monthly_budget ?? undefined}
        />

        {selectedMonth && (
          <MonthNotes
            period={selectedMonth.period}
            initialNotes={selectedMonth.notes || ""}
            initialBudget={selectedMonth.monthly_budget || 0}
            onSave={(notes, budget) =>
              mutations.updateMonth.mutateAsync({
                id: selectedMonth.id,
                notes,
                monthly_budget: budget,
              })
            }
            disabled={mutations.updateMonth.isPending}
          />
        )}

        <section className="grid gap-6 xl:grid-cols-2">
          <FinanceTable
            title="Despesas"
            type="expense"
            entries={entries?.expenses || []}
            hasPreviousMonth={!!previousMonth}
            onAdd={() =>
              userId &&
              selectedMonth &&
              mutations.createExpense.mutate({
                user_id: userId,
                month_id: selectedMonth.id,
                description: "Nova despesa",
                amount: 0,
                due_date: selectedMonth.period,
                paid: false,
                notes: null,
                sort_order: entries?.expenses.length || 0,
              })
            }
            onUpdate={(id, payload) =>
              selectedMonth &&
              mutations.updateExpense.mutate({
                id,
                monthId: selectedMonth.id,
                payload,
              })
            }
            onDelete={(id) =>
              selectedMonth &&
              mutations.deleteExpense.mutate({
                id,
                monthId: selectedMonth.id,
              })
            }
            onRepeatPrevious={handleRepeatPreviousExpenses}
          />

          <FinanceTable
            title="Entradas"
            type="income"
            entries={entries?.incomes || []}
            hasPreviousMonth={!!previousMonth}
            onAdd={() =>
              userId &&
              selectedMonth &&
              mutations.createIncome.mutate({
                user_id: userId,
                month_id: selectedMonth.id,
                description: "Nova entrada",
                amount: 0,
                entry_date: selectedMonth.period,
                received: false,
                notes: null,
                sort_order: entries?.incomes.length || 0,
              })
            }
            onUpdate={(id, payload) =>
              selectedMonth &&
              mutations.updateIncome.mutate({
                id,
                monthId: selectedMonth.id,
                payload,
              })
            }
            onDelete={(id) =>
              selectedMonth &&
              mutations.deleteIncome.mutate({
                id,
                monthId: selectedMonth.id,
              })
            }
            onRepeatPrevious={handleRepeatPreviousIncomes}
          />
        </section>
      </div>
    </main>
  );
}
