import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts";

interface FinanceChartsProps {
  expenses: any[];
  incomes: any[];
  monthlyBudget?: number;
}

export function FinanceCharts({ expenses, incomes, monthlyBudget }: FinanceChartsProps) {
  const pieData = [
    { name: "Despesas", value: expenses.reduce((acc, curr) => acc + Number(curr.amount), 0) },
    { name: "Entradas", value: incomes.reduce((acc, curr) => acc + Number(curr.amount), 0) },
  ];

  const barData = [
    {
      name: "Resumo",
      Despesas: pieData[0].value,
      Entradas: pieData[1].value,
    },
  ];

  const expensesByCategory = expenses.reduce(
    (acc, curr) => {
      const cat = curr.category || "Sem categoria";
      acc[cat] = (acc[cat] || 0) + Number(curr.amount);
      return acc;
    },
    {} as Record<string, number>,
  );

  const categoryData = Object.entries(expensesByCategory).map(([name, value]) => ({ name, value }));

  const COLORS = [
    "oklch(0.577 0.245 27.325)",
    "oklch(0.6 0.118 184.704)",
    "oklch(0.65 0.15 250)",
    "oklch(0.7 0.18 300)",
    "oklch(0.75 0.2 350)",
  ];

  return (
    <section className="grid gap-6 md:grid-cols-2">
      <Card className="rounded-lg shadow-sm border-none bg-card/50 backdrop-blur-md">
        <CardHeader className="p-4 pb-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Distribuição de Fluxo
          </CardTitle>
        </CardHeader>
        <CardContent className="h-[250px] p-4">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "oklch(var(--background))",
                  borderColor: "oklch(var(--border))",
                  borderRadius: "var(--radius)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="rounded-lg shadow-sm border-none bg-card/50 backdrop-blur-md">
        <CardHeader className="p-4 pb-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Comparativo de Valores
          </CardTitle>
        </CardHeader>
        <CardContent className="h-[250px] p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(var(--border))" />
              <XAxis dataKey="name" hide />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: "transparent" }}
                contentStyle={{
                  backgroundColor: "oklch(var(--background))",
                  borderColor: "oklch(var(--border))",
                  borderRadius: "var(--radius)",
                }}
              />
              <Bar dataKey="Entradas" fill={COLORS[1]} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Despesas" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="rounded-lg shadow-sm border-none bg-card/50 backdrop-blur-md">
        <CardHeader className="p-4 pb-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Gastos por Categoria
          </CardTitle>
        </CardHeader>
        <CardContent className="h-[250px] p-4">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {categoryData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "oklch(var(--background))",
                  borderColor: "oklch(var(--border))",
                  borderRadius: "var(--radius)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {monthlyBudget && monthlyBudget > 0 && (
        <Card className="rounded-lg shadow-sm border-none bg-card/50 backdrop-blur-md md:col-span-2">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Progresso da Meta de Gastos
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="flex items-end justify-between mb-2">
              <span className="text-2xl font-bold">
                {((pieData[0].value / monthlyBudget) * 100).toFixed(1)}%
              </span>
              <span className="text-sm text-muted-foreground">
                Gasto: R$ {pieData[0].value.toFixed(2)} / Meta: R$ {monthlyBudget.toFixed(2)}
              </span>
            </div>
            <div className="h-4 w-full bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${pieData[0].value > monthlyBudget ? "bg-destructive" : "bg-primary"}`}
                style={{ width: `${Math.min((pieData[0].value / monthlyBudget) * 100, 100)}%` }}
              />
            </div>
            {pieData[0].value > monthlyBudget && (
              <p className="mt-2 text-xs text-destructive font-medium">
                Atenção: Você ultrapassou a meta definida para este mês!
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}
