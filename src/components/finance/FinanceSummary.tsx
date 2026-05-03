import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/finance-utils";

interface FinanceSummaryProps {
  summary: {
    totalExpenses: number;
    totalIncome: number;
    totalPaid: number;
    totalReceived: number;
    balance: number;
    pending: number;
  };
}

export function FinanceSummary({ summary }: FinanceSummaryProps) {
  const stats = [
    { label: "Despesas", value: formatCurrency(summary.totalExpenses) },
    { label: "Entradas", value: formatCurrency(summary.totalIncome) },
    { label: "Pago", value: formatCurrency(summary.totalPaid) },
    { label: "Recebido", value: formatCurrency(summary.totalReceived) },
    { label: "Saldo", value: formatCurrency(summary.balance) },
    { label: "Pendências", value: String(summary.pending) },
  ];

  return (
    <section className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
      {stats.map(({ label, value }) => (
        <Card key={label} className="rounded-lg shadow-sm border-none bg-card/50 backdrop-blur-md">
          <CardHeader className="space-y-0 p-4 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xl font-semibold text-foreground">{value}</CardContent>
        </Card>
      ))}
    </section>
  );
}
