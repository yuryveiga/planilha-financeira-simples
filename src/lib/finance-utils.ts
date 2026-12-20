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
  "Moradia",
  "Contas",
  "Saúde",
  "Cartão",
  "Empréstimo",
  "Família",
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
  const totalExpenses = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalIncome = incomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalReceived = incomes.reduce(
    (sum, item) => sum + (item.received ? Number(item.amount || 0) : 0),
    0,
  );
  const totalPaid = expenses.reduce((sum, item) => {
    if (!item.paid) return sum;
    const paidValue =
      item.paid_amount !== null && item.paid_amount !== undefined
        ? Number(item.paid_amount)
        : Number(item.amount || 0);
    return sum + (Number.isFinite(paidValue) ? paidValue : 0);
  }, 0);
  const totalToPay = expenses.reduce(
    (sum, item) => sum + (item.paid ? 0 : Number(item.amount || 0)),
    0,
  );

  return {
    totalExpenses,
    totalIncome,
    totalReceived,
    totalPaid,
    totalToPay,
    currentBalance: totalReceived - totalPaid,
    surplus: totalIncome - totalExpenses,
  };
}

/** Data de hoje no fuso local, no formato YYYY-MM-DD. */
export function todayISO() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Soma dias a uma data YYYY-MM-DD no fuso local. */
export function addDaysISO(isoDate: string, days: number) {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
}

/** Formata data YYYY-MM-DD para dd/mm/aaaa. */
export function formatDateBR(value: string | null | undefined) {
  if (!value || value.length < 10) return "";
  const [y, m, d] = value.slice(0, 10).split("-");
  if (!y || !m || !d) return "";
  return `${d}/${m}/${y}`;
}

/** Ordena por uma coluna de data (vazias no fim); empate mantém sort_order. */
export function sortByDate<T extends Record<string, any>>(items: T[], dateKey: string): T[] {
  return [...items].sort((a, b) => {
    const da: string = a[dateKey] || "";
    const db: string = b[dateKey] || "";
    if (da !== db) {
      if (!da) return 1;
      if (!db) return -1;
      return da < db ? -1 : 1;
    }
    return (a.sort_order ?? 0) - (b.sort_order ?? 0);
  });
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
