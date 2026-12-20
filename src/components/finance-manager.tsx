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
  formatCurrency,
  formatDateBR,
  sortByDate,
} from "@/lib/finance-utils";
import { ensureSeedData, fetchExpenses } from "@/lib/finance-client";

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
    if (!selectedPeriod || months.length === 0) return null;
    const targetPrefix = selectedPeriod.slice(0, 7);
    const [year, month] = targetPrefix.split("-").map(Number);
    if (!Number.isFinite(year) || !Number.isFinite(month)) return null;

    // Mês anterior no calendário (ex.: 2027-01 -> 2026-12)
    const prevYear = month === 1 ? year - 1 : year;
    const prevMonthNum = month === 1 ? 12 : month - 1;
    const prevPrefix = `${prevYear}-${String(prevMonthNum).padStart(2, "0")}`;

    const exact = months.find((m) => m.period.slice(0, 7) === prevPrefix);
    if (exact) return exact;

    // Se o mês anterior exato não existir, usa o mês mais recente antes do atual
    const earlier = months
      .filter((m) => m.period.slice(0, 7) < targetPrefix)
      .sort((a, b) => a.period.localeCompare(b.period));
    return earlier.at(-1) ?? null;
  }, [months, selectedPeriod]);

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
      const prevExpenses = await fetchExpenses(previousMonth.id);

      const newExpenses = prevExpenses.map((exp, index) => ({
        user_id: userId,
        month_id: selectedMonth.id,
        description: exp.description,
        amount: exp.amount,
        due_date: adjustDateToMonth(exp.due_date, selectedMonth.period),
        paid: false,
        paid_amount: null,
        categoria: exp.categoria ?? null,
        notes: exp.notes,
        sort_order: (entries?.expenses.length || 0) + index,
      }));

      if (newExpenses.length > 0) {
        await mutations.createExpensesBatch.mutateAsync(newExpenses);
      }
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

  const handleExportPDF = async () => {
    if (!selectedMonth || !entries) return;

    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);

    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const yearMonth = selectedPeriod.slice(0, 7); // AAAA-MM
    const [year, month] = yearMonth.split("-");
    const title = `Gerenciador financeiro - ${month}/${year}`;

    doc.setFontSize(16);
    doc.text(title, 14, 18);

    // Resumo
    doc.setFontSize(10);
    const summaryRows = [
      ["Entradas", formatCurrency(summary.totalIncome)],
      ["Despesas", formatCurrency(summary.totalExpenses)],
      ["Saldo atual", formatCurrency(summary.currentBalance)],
      ["Sobra prevista", formatCurrency(summary.surplus)],
    ];
    autoTable(doc, {
      startY: 24,
      head: [["Resumo", "Valor"]],
      body: summaryRows,
      theme: "grid",
      headStyles: { fillColor: [30, 41, 59] },
      columnStyles: { 1: { halign: "right" } },
      tableWidth: 90,
      margin: { left: 14 },
    });

    let currentY = (doc as any).lastAutoTable?.finalY ?? 56;
    currentY += 10;

    // Despesas
    const sortedExpenses = sortByDate(entries.expenses, "due_date");
    doc.setFontSize(12);
    doc.text("Despesas", 14, currentY);
    autoTable(doc, {
      startY: currentY + 3,
      head: [["Descrição", "Categoria", "Valor", "Vencimento", "Pago", "Obs."]],
      body:
        sortedExpenses.length > 0
          ? sortedExpenses.map((e) => [
              e.description || "",
              (e as any).categoria ?? (e as any).category ?? "",
              formatCurrency(Number(e.amount || 0)),
              formatDateBR(e.due_date),
              e.paid ? "Sim" : "Não",
              e.notes || "",
            ])
          : [["Nenhuma despesa registrada", "", "", "", "", ""]],
      theme: "striped",
      headStyles: { fillColor: [220, 38, 38] },
      styles: { fontSize: 8 },
      columnStyles: { 2: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });

    currentY = ((doc as any).lastAutoTable?.finalY ?? currentY + 20) + 10;

    // Entradas
    const sortedIncomes = sortByDate(entries.incomes, "entry_date");
    doc.setFontSize(12);
    doc.text("Entradas", 14, currentY);
    autoTable(doc, {
      startY: currentY + 3,
      head: [["Data", "Descrição", "Valor", "Recebido", "Obs."]],
      body:
        sortedIncomes.length > 0
          ? sortedIncomes.map((i) => [
              formatDateBR(i.entry_date),
              i.description || "",
              formatCurrency(Number(i.amount || 0)),
              i.received ? "Sim" : "Não",
              i.notes || "",
            ])
          : [["", "Nenhuma entrada registrada", "", "", ""]],
      theme: "striped",
      headStyles: { fillColor: [13, 148, 136] },
      styles: { fontSize: 8 },
      columnStyles: { 2: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });

    // Observações do mês
    const monthNotes = selectedMonth.notes?.trim();
    if (monthNotes) {
      currentY = ((doc as any).lastAutoTable?.finalY ?? currentY + 20) + 10;
      if (currentY > 270) {
        doc.addPage();
        currentY = 20;
      }
      doc.setFontSize(12);
      doc.text("Observações do mês", 14, currentY);
      doc.setFontSize(9);
      const wrapped = doc.splitTextToSize(monthNotes, 182);
      doc.text(wrapped, 14, currentY + 6);
    }

    doc.save(`financeiro-${yearMonth}.pdf`);
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
        <FinanceHeader
          selectedPeriod={selectedPeriod}
          onMonthChange={handleMonthChange}
          onExport={handleExport}
          onExportPDF={handleExportPDF}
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
                categoria: null,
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
