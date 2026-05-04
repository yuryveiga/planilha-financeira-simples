import { useMemo, useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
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
  LineChart,
  Line,
  PieChart,
  Pie,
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
import { useFinance } from "@/hooks/use-finance";
import { supabase } from "@/integrations/supabase/client";
import { ensureSeedData } from "@/lib/finance-client";
import { formatCurrency } from "@/lib/finance-utils";
import type { FinanceExpense, FinanceIncome } from "@/lib/finance-utils";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard anual — Gerenciador financeiro" },
      {
        name: "description",
        content:
          "Visão consolidada do ano: despesas, entradas, saldo e categorias agregadas de todos os meses.",
      },
      { property: "og:title", content: "Dashboard anual — Gerenciador financeiro" },
      {
        property: "og:description",
        content:
          "Visão consolidada do ano: despesas, entradas, saldo e categorias agregadas de todos os meses.",
      },
    ],
  }),
  component: DashboardPage,
});

const MONTH_LABELS = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent))",
  "hsl(var(--secondary))",
  "hsl(var(--muted-foreground))",
  "hsl(var(--destructive))",
  "hsl(var(--ring))",
  "hsl(var(--chart-1, var(--primary)))",
  "hsl(var(--chart-2, var(--accent)))",
];

function DashboardPage() {
  const { userId, months, isLoading } = useFinance();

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
    () =>
      months.filter(
        (m) => new Date(`${m.period}T12:00:00`).getFullYear() === selectedYear,
      ),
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

  const monthlySeries = useMemo(() => {
    const base = MONTH_LABELS.map((label, i) => ({
      month: label,
      monthIndex: i,
      despesas: 0,
      entradas: 0,
      saldo: 0,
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
      row.saldo = row.entradas - row.despesas;
    });
    return base;
  }, [expenses, incomes, monthIdToIndex]);

  const totals = useMemo(() => {
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const totalIncomes = incomes.reduce((s, e) => s + Number(e.amount), 0);
    const totalPaid = expenses.reduce(
      (s, e) => s + (e.paid ? Number(e.amount) : 0),
      0,
    );
    const totalReceived = incomes.reduce(
      (s, e) => s + (e.received ? Number(e.amount) : 0),
      0,
    );
    const monthsWithData = monthlySeries.filter(
      (m) => m.despesas > 0 || m.entradas > 0,
    ).length;
    return {
      totalExpenses,
      totalIncomes,
      totalPaid,
      totalReceived,
      balance: totalIncomes - totalExpenses,
      avgExpensesPerMonth: monthsWithData ? totalExpenses / monthsWithData : 0,
      avgIncomesPerMonth: monthsWithData ? totalIncomes / monthsWithData : 0,
      pendingExpenses: expenses.filter((e) => !e.paid).length,
      pendingIncomes: incomes.filter((i) => !i.received).length,
    };
  }, [expenses, incomes, monthlySeries]);

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => {
      const key = e.category || "Sem categoria";
      map.set(key, (map.get(key) ?? 0) + Number(e.amount));
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
        <header className="flex flex-col gap-4 border-b pb-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="sm" className="-ml-2">
                <Link to="/">
                  <ArrowLeft className="h-4 w-4" />
                  Voltar
                </Link>
              </Button>
            </div>
            <h1 className="text-3xl font-semibold text-foreground">Dashboard anual</h1>
            <p className="text-sm text-muted-foreground">
              Visão consolidada de todos os meses do ano selecionado.
            </p>
          </div>

          <div className="flex items-end gap-2">
            <div className="grid gap-2">
              <label className="text-sm font-medium" htmlFor="year-select">
                Ano
              </label>
              <Select
                value={selectedYear?.toString() ?? ""}
                onValueChange={(v) => setSelectedYear(Number(v))}
              >
                <SelectTrigger id="year-select" className="w-32">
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
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : yearMonths.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              Nenhum dado encontrado para {selectedYear}.
            </CardContent>
          </Card>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard label="Total entradas" value={formatCurrency(totals.totalIncomes)} />
              <SummaryCard label="Total despesas" value={formatCurrency(totals.totalExpenses)} />
              <SummaryCard
                label="Saldo do ano"
                value={formatCurrency(totals.balance)}
                accent={totals.balance >= 0 ? "positive" : "negative"}
              />
              <SummaryCard
                label="Pendências"
                value={`${totals.pendingExpenses + totals.pendingIncomes}`}
                hint={`${totals.pendingExpenses} despesas · ${totals.pendingIncomes} entradas`}
              />
              <SummaryCard label="Recebido" value={formatCurrency(totals.totalReceived)} />
              <SummaryCard label="Pago" value={formatCurrency(totals.totalPaid)} />
              <SummaryCard
                label="Média entradas/mês"
                value={formatCurrency(totals.avgIncomesPerMonth)}
              />
              <SummaryCard
                label="Média despesas/mês"
                value={formatCurrency(totals.avgExpensesPerMonth)}
              />
            </section>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Entradas vs despesas por mês</CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="month" className="text-xs" />
                    <YAxis
                      className="text-xs"
                      tickFormatter={(v) => formatCurrency(Number(v))}
                      width={90}
                    />
                    <Tooltip
                      formatter={(v: number) => formatCurrency(Number(v))}
                      contentStyle={{
                        background: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Legend />
                    <Bar dataKey="entradas" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="despesas" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <div className="grid gap-6 xl:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Saldo mensal</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlySeries}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis
                        className="text-xs"
                        tickFormatter={(v) => formatCurrency(Number(v))}
                        width={90}
                      />
                      <Tooltip
                        formatter={(v: number) => formatCurrency(Number(v))}
                        contentStyle={{
                          background: "hsl(var(--background))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="saldo"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Despesas por categoria</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  {expenseByCategory.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                      Sem despesas no ano.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={expenseByCategory}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={90}
                          label={(entry) => entry.name}
                        >
                          {expenseByCategory.map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(v: number) => formatCurrency(Number(v))}
                          contentStyle={{
                            background: "hsl(var(--background))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: 8,
                            fontSize: 12,
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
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
  accent?: "positive" | "negative";
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p
          className={`mt-1 text-xl font-semibold ${
            accent === "positive"
              ? "text-primary"
              : accent === "negative"
                ? "text-destructive"
                : "text-foreground"
          }`}
        >
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}
