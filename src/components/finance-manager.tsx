import { useState, useMemo, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { FinanceHeader } from "./finance/FinanceHeader";
import { FinanceSummary } from "./finance/FinanceSummary";
import { FinanceTable } from "./finance/FinanceTable";
import { useFinance } from "@/hooks/use-finance";
import {
  getExpenseSummary,
  toMonthStart,
  adjustDateToMonth,
  exportToCSV,
} from "@/lib/finance-utils";
import { ensureSeedData, fetchExpenses, fetchIncomes } from "@/lib/finance-client";

export function FinanceManager() {
  const { userId, months, isLoading, useMonthEntries, mutations } = useFinance();
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [isCopying, setIsCopying] = useState(false);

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

  const handleCopyPreviousMonth = async () => {
    if (!userId || !selectedMonth || !previousMonth || isCopying) return;
    setIsCopying(true);
    try {
      const [prevExpenses, prevIncomes] = await Promise.all([
        fetchExpenses(previousMonth.id),
        fetchIncomes(previousMonth.id),
      ]);

      const newExpenses = prevExpenses.map((exp, index) => ({
        user_id: userId,
        month_id: selectedMonth.id,
        description: exp.description,
        amount: exp.amount,
        due_date: adjustDateToMonth(exp.due_date, selectedMonth.period),
        paid: false,
        paid_amount: null,
        notes: exp.notes,
        sort_order: (entries?.expenses.length || 0) + index,
      }));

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

      await Promise.all([
        newExpenses.length > 0
          ? mutations.createExpensesBatch.mutateAsync(newExpenses)
          : Promise.resolve(),
        newIncomes.length > 0
          ? mutations.createIncomesBatch.mutateAsync(newIncomes)
          : Promise.resolve(),
      ]);
    } finally {
      setIsCopying(false);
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
          onCopyPreviousMonth={handleCopyPreviousMonth}
          canCopyPreviousMonth={!!selectedMonth && !!previousMonth}
          isCopying={isCopying}
        />

        <FinanceSummary summary={summary} />

        <section className="grid gap-6 xl:grid-cols-2">
          <FinanceTable
            title="Despesas"
            type="expense"
            entries={entries?.expenses || []}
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
                paid_amount: null,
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
          />

          <FinanceTable
            title="Entradas"
            type="income"
            entries={entries?.incomes || []}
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
          />
        </section>
      </div>
    </main>
  );
}
