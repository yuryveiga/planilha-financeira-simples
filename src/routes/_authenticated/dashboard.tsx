import { useMemo, useState, useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, ArrowLeft } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
  Cell,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useFinance } from "@/hooks/use-finance";
import { supabase } from "@/integrations/supabase/client";
import { ensureSeedData } from "@/lib/finance-client";
import { formatCurrency } from "@/lib/finance-utils";
import type { FinanceExpense, FinanceIncome } from "@/lib/finance-utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard anual — Gerenciador financeiro" },
      {
        name: "description",
        content: "Visão consolidada do ano: entradas, despesas, sobra mensal e resumo por mês.",
      },
      { property: "og:title", content: "Dashboard anual — Gerenciador financeiro" },
      {
        property: "og:description",
        content: "Visão consolidada do ano: entradas, despesas, sobra mensal e resumo por mês.",
      },
    ],
  }),
  component: DashboardPage,
});

const COLORS = {
  income: "#0d9488",
  expense: "#dc2626",
  balance: "#2563eb",
  grid: "#E5E7EB",
  axisText: "#6B7280",
  zeroLine: "#9CA3AF",
} as const;

const CARD_CLASS = "rounded-[12px] border border-[#E5E7EB] bg-white shadow-none";

const MONTH_LABELS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

const MONTH_FULL_LABELS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function formatCompactCurrency(value: number) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (abs >= 1_000_000) {
    const scaled = (abs / 1_000_000).toLocaleString("pt-BR", {
      maximumFractionDigits: 1,
    });
    return `${sign}R$ ${scaled} mi`;
  }
  if (abs >= 1_000) {
    const scaled = (abs / 1_000).toLocaleString("pt-BR", {
      maximumFractionDigits: 1,
    });
    return `${sign}R$ ${scaled} mil`;
  }
  return `${sign}R$ ${abs.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
}

function DashboardPage() {
  const { userId, months, isLoading } = useFinance();
  const navigate = useNavigate();

  useEffect(() => {
    if (userId) void ensureSeedData(userId);
  }, [userId]);

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    months.forEach((m) => years.add(new Date(`${m.period}T12:00:00`).getFullYear()));
    if (years.size === 0) years.add(new Date().getFullYear());
    return Array.from(years).sort((a, b) => b - a);
  }, [months]);

  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  useEffect(() => {
    if (selectedYear === null && availableYears.length > 0) {
      setSelectedYear(availableYears[0]);
    }
  }, [availableYears, selectedYear]);

  const yearMonths = useMemo(
    () => months.filter((m) => new Date(`${m.period}T12:00:00`).getFullYear() === selectedYear),
    [months, selectedYear],
  );

  const monthIds = useMemo(() => yearMonths.map((m) => m.id), [yearMonths]);

  const { data: yearData, isLoading: isYearLoading } = useQuery({
    queryKey: ["finance-year", userId, selectedYear, monthIds],
    enabled: !!userId && monthIds.length > 0,
    queryFn: async () => {
      const [expensesRes, incomesRes] = await Promise.all([
        supabase.from("finance_expenses").select("*").in("month_id", monthIds),
        supabase.from("finance_incomes").select("*").in("month_id", monthIds),
      ]);
      if (expensesRes.error) throw expensesRes.error;
      if (incomesRes.error) throw incomesRes.error;
      return {
        expenses: (expensesRes.data ?? []) as FinanceExpense[],
        incomes: (incomesRes.data ?? []) as FinanceIncome[],
      };
    },
  });

  const expenses = yearData?.expenses ?? [];
  const incomes = yearData?.incomes ?? [];

  const monthIdToIndex = useMemo(() => {
    const map = new Map<string, number>();
    yearMonths.forEach((m) => {
      map.set(m.id, new Date(`${m.period}T12:00:00`).getMonth());
    });
    return map;
  }, [yearMonths]);

  const periodByIndex = useMemo(() => {
    const map = new Map<number, string>();
    yearMonths.forEach((m) => {
      map.set(new Date(`${m.period}T12:00:00`).getMonth(), m.period);
    });
    return map;
  }, [yearMonths]);

  const monthlySeries = useMemo(() => {
    const base = MONTH_LABELS.map((label, i) => ({
      month: label,
      fullMonth: MONTH_FULL_LABELS[i],
      monthIndex: i,
      period:
        periodByIndex.get(i) ??
        (selectedYear ? `${selectedYear}-${String(i + 1).padStart(2, "0")}-01` : ""),
      despesas: 0,
      entradas: 0,
      sobra: 0,
    }));
    expenses.forEach((e) => {
      const i = monthIdToIndex.get(e.month_id);
      if (i !== undefined) base[i].despesas += Number(e.amount);
    });
    incomes.forEach((inc) => {
      const i = monthIdToIndex.get(inc.month_id);
      if (i !== undefined) base[i].entradas += Number(inc.amount);
    });
    base.forEach((row) => {
      row.sobra = row.entradas - row.despesas;
    });
    return base;
  }, [expenses, incomes, monthIdToIndex, periodByIndex, selectedYear]);

  const totals = useMemo(() => {
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const totalIncomes = incomes.reduce((s, e) => s + Number(e.amount), 0);
    const totalReceived = incomes.reduce((s, i) => s + (i.received ? Number(i.amount) : 0), 0);
    const totalPaid = expenses.reduce((s, e) => {
      if (!e.paid) return s;
      const paidValue =
        e.paid_amount !== null && e.paid_amount !== undefined
          ? Number(e.paid_amount)
          : Number(e.amount || 0);
      return s + (Number.isFinite(paidValue) ? paidValue : 0);
    }, 0);
    const currentBalance = totalReceived - totalPaid;
    const surplus = totalIncomes - totalExpenses;
    const monthsWithData = monthlySeries.filter((m) => m.despesas > 0 || m.entradas > 0).length;
    const savedPercent = totalIncomes > 0 ? (surplus / totalIncomes) * 100 : null;
    const avgSurplusPerMonth = monthsWithData > 0 ? surplus / monthsWithData : 0;

    return {
      totalExpenses,
      totalIncomes,
      currentBalance,
      surplus,
      savedPercent,
      avgSurplusPerMonth,
    };
  }, [expenses, incomes, monthlySeries]);

  const handleOpenMonth = (period: string) => {
    if (!period) return;
    navigate({ to: "/", search: { period } as any });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <Loader2 className="h-6 w-6 animate-spin text-[#6B7280]" />
      </div>
    );
  }

  const tooltipStyle = {
    backgroundColor: "#FFFFFF",
    border: `1px solid ${COLORS.grid}`,
    borderRadius: 8,
    fontSize: 12,
    color: "#111827",
    boxShadow: "none",
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
        <header className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="sm" className="-ml-2 text-[#6B7280]">
                <Link to="/">
                  <ArrowLeft className="h-4 w-4" />
                  Voltar
                </Link>
              </Button>
            </div>
            <h1 className="text-3xl font-semibold text-foreground">Dashboard anual</h1>
            <p className="text-sm text-[#6B7280]">
              Visão consolidada de todos os meses do ano selecionado.
            </p>
          </div>

          <div className="flex items-end gap-2">
            <div className="grid gap-2">
              <label className="text-sm font-medium text-foreground" htmlFor="year-select">
                Ano
              </label>
              <Select
                value={selectedYear?.toString() ?? ""}
                onValueChange={(v) => setSelectedYear(Number(v))}
              >
                <SelectTrigger
                  id="year-select"
                  className="w-32 border-[#E5E7EB] bg-white shadow-none"
                >
                  <SelectValue placeholder="Ano" />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map((y) => (
                    <SelectItem key={y} value={y.toString()}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </header>

        {isYearLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-[#6B7280]" />
          </div>
        ) : yearMonths.length === 0 ? (
          <Card className={CARD_CLASS}>
            <CardContent className="py-12 text-center text-sm text-[#6B7280]">
              Nenhum dado encontrado para {selectedYear}.
            </CardContent>
          </Card>
        ) : (
          <>
            <section className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard label="Entradas no ano" value={formatCurrency(totals.totalIncomes)} />
              <SummaryCard label="Despesas no ano" value={formatCurrency(totals.totalExpenses)} />
              <SummaryCard
                label="Saldo do ano"
                value={formatCurrency(totals.currentBalance)}
                accent="balance"
                hint={`Previsto: ${formatCurrency(totals.surplus)}${
                  totals.savedPercent !== null
                    ? ` · ${totals.savedPercent.toFixed(1).replace(".", ",")}% guardada`
                    : ""
                }`}
              />
              <SummaryCard
                label="Sobra média por mês"
                value={formatCurrency(totals.avgSurplusPerMonth)}
                accent={totals.avgSurplusPerMonth >= 0 ? "positive" : "negative"}
              />
            </section>

            <Card className={CARD_CLASS}>
              <CardHeader>
                <CardTitle className="text-base font-semibold text-foreground">
                  Entradas vs despesas por mês
                </CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="month"
                      axisLine={{ stroke: COLORS.grid }}
                      tickLine={{ stroke: COLORS.grid }}
                      tick={{ fill: COLORS.axisText, fontSize: 12 }}
                    />
                    <YAxis
                      axisLine={{ stroke: COLORS.grid }}
                      tickLine={{ stroke: COLORS.grid }}
                      tick={{ fill: COLORS.axisText, fontSize: 12 }}
                      tickFormatter={formatCompactCurrency}
                      width={80}
                    />
                    <Tooltip
                      formatter={(v: number, name: string) => [
                        formatCurrency(Number(v)),
                        name === "entradas" ? "Entradas" : "Despesas",
                      ]}
                      labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullMonth ?? ""}
                      contentStyle={tooltipStyle}
                      cursor={{ fill: "#F1F5F9" }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: 12, color: COLORS.axisText }}
                      formatter={(value) => (value === "entradas" ? "Entradas" : "Despesas")}
                    />
                    <Bar
                      dataKey="entradas"
                      name="entradas"
                      fill={COLORS.income}
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="despesas"
                      name="despesas"
                      fill={COLORS.expense}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
              <Card className={CARD_CLASS}>
                <CardHeader>
                  <CardTitle className="text-base font-semibold text-foreground">
                    Sobra mensal
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={monthlySeries}
                      margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="month"
                        axisLine={{ stroke: COLORS.grid }}
                        tickLine={{ stroke: COLORS.grid }}
                        tick={{ fill: COLORS.axisText, fontSize: 12 }}
                      />
                      <YAxis
                        axisLine={{ stroke: COLORS.grid }}
                        tickLine={{ stroke: COLORS.grid }}
                        tick={{ fill: COLORS.axisText, fontSize: 12 }}
                        tickFormatter={formatCompactCurrency}
                        width={80}
                      />
                      <ReferenceLine y={0} stroke={COLORS.zeroLine} strokeWidth={1} />
                      <Tooltip
                        formatter={(v: number) => [formatCurrency(Number(v)), "Sobra"]}
                        labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullMonth ?? ""}
                        contentStyle={tooltipStyle}
                        cursor={{ fill: "#F1F5F9" }}
                      />
                      <Bar dataKey="sobra" radius={[4, 4, 0, 0]}>
                        {monthlySeries.map((entry) => (
                          <Cell
                            key={entry.month}
                            fill={entry.sobra >= 0 ? COLORS.income : COLORS.expense}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className={CARD_CLASS}>
                <CardHeader>
                  <CardTitle className="text-base font-semibold text-foreground">
                    Resumo por mês
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-[#E5E7EB] hover:bg-transparent">
                          <TableHead className="pl-6 text-xs font-medium text-[#6B7280]">
                            Mês
                          </TableHead>
                          <TableHead className="text-right text-xs font-medium text-[#6B7280]">
                            Entradas
                          </TableHead>
                          <TableHead className="text-right text-xs font-medium text-[#6B7280]">
                            Despesas
                          </TableHead>
                          <TableHead className="pr-6 text-right text-xs font-medium text-[#6B7280]">
                            Sobra
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {monthlySeries.map((row) => (
                          <TableRow
                            key={row.month}
                            onClick={() => handleOpenMonth(row.period)}
                            className="cursor-pointer border-[#E5E7EB] transition-colors hover:bg-[#F8FAFC]"
                          >
                            <TableCell className="pl-6 text-sm font-medium text-foreground">
                              {row.fullMonth}
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums text-foreground">
                              {formatCurrency(row.entradas)}
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums text-foreground">
                              {formatCurrency(row.despesas)}
                            </TableCell>
                            <TableCell
                              className="pr-6 text-right text-sm font-medium tabular-nums"
                              style={{
                                color: row.sobra >= 0 ? COLORS.income : COLORS.expense,
                              }}
                            >
                              {formatCurrency(row.sobra)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      <TableFooter className="border-t border-[#E5E7EB] bg-[#F8FAFC]">
                        <TableRow className="hover:bg-[#F8FAFC]">
                          <TableCell className="pl-6 text-sm font-bold text-foreground">
                            Total
                          </TableCell>
                          <TableCell className="text-right text-sm font-bold tabular-nums text-foreground">
                            {formatCurrency(totals.totalIncomes)}
                          </TableCell>
                          <TableCell className="text-right text-sm font-bold tabular-nums text-foreground">
                            {formatCurrency(totals.totalExpenses)}
                          </TableCell>
                          <TableCell
                            className="pr-6 text-right text-sm font-bold tabular-nums"
                            style={{
                              color: totals.surplus >= 0 ? COLORS.income : COLORS.expense,
                            }}
                          >
                            {formatCurrency(totals.surplus)}
                          </TableCell>
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: "positive" | "negative" | "balance";
}) {
  const colorStyle =
    accent === "positive"
      ? { color: COLORS.income }
      : accent === "negative"
        ? { color: COLORS.expense }
        : accent === "balance"
          ? { color: COLORS.balance }
          : undefined;

  return (
    <Card className={CARD_CLASS}>
      <CardContent className="p-6">
        <p className="text-xs font-medium text-[#6B7280]">{label}</p>
        <p
          className="mt-2 text-[28px] leading-tight font-semibold tabular-nums text-foreground"
          style={colorStyle}
        >
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-[#6B7280]">{hint}</p>}
      </CardContent>
    </Card>
  );
}
