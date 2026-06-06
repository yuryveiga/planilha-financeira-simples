import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type FinanceMonth = Tables<"finance_months">;
export type FinanceExpense = Tables<"finance_expenses">;
export type FinanceIncome = Tables<"finance_incomes">;

export type FinanceMonthInsert = TablesInsert<"finance_months">;
export type FinanceExpenseInsert = TablesInsert<"finance_expenses">;
export type FinanceIncomeInsert = TablesInsert<"finance_incomes">;

export type FinanceExpenseUpdate = TablesUpdate<"finance_expenses">;
export type FinanceIncomeUpdate = TablesUpdate<"finance_incomes">;
export type FinanceMonthUpdate = TablesUpdate<"finance_months">;

export const FINANCE_CATEGORIES = [
  "Alimentação",
  "Transporte",
  "Lazer",
  "Aluguel",
  "Saúde",
  "Educação",
  "Trabalho",
  "Outros",
] as const;

export type FinanceCategory = (typeof FINANCE_CATEGORIES)[number];

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatMonthLabel(period: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(new Date(`${period}T12:00:00`));
}

export function toMonthInputValue(period: string) {
  return period.slice(0, 7);
}

export function toMonthStart(value: string) {
  return `${value}-01`;
}

export function adjustDateToMonth(dateStr: string | null, targetPeriod: string) {
  if (!dateStr || dateStr.length < 10) return targetPeriod;
  // Combine YYYY-MM from target with -DD from source
  return `${targetPeriod.slice(0, 8)}${dateStr.slice(8)}`;
}

export function sanitizeText(value: string, maxLength = 160) {
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

export function sanitizeNotes(value: string, maxLength = 500) {
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

export function parseAmount(value: string | number) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? Number(value.toFixed(2)) : 0;
  }

  const normalized = value
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.-]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? Number(parsed.toFixed(2)) : 0;
}

export function isValidDate(value: string | null) {
  return !value || /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function getExpenseSummary(expenses: FinanceExpense[], incomes: FinanceIncome[]) {
  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0);
  const totalIncome = incomes.reduce((sum, item) => sum + item.amount, 0);
  const totalPaid = expenses.reduce((sum, item) => sum + (item.paid ? item.amount : 0), 0);
  const totalReceived = incomes.reduce((sum, item) => sum + (item.received ? item.amount : 0), 0);
  const pending =
    expenses.filter((item) => !item.paid).length + incomes.filter((item) => !item.received).length;

  return {
    totalExpenses,
    totalIncome,
    totalPaid,
    totalReceived,
    balance: totalReceived - totalPaid,
    pending,
  };
}

export function exportToCSV(filename: string, rows: any[]) {
  if (!rows.length) return;

  const headers = Object.keys(rows[0]).join(",");
  const csvContent = [
    headers,
    ...rows.map((row) =>
      Object.values(row)
        .map((value) => `"${value}"`)
        .join(","),
    ),
  ].join("\n");

  // Add BOM for UTF-8 Excel support
  const blob = new Blob(["\ufeff", csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
