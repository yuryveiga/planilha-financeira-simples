import {
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  CheckCircle2,
  Clock,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/finance-utils";
import { cn } from "@/lib/utils";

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
    {
      label: "Entradas",
      value: formatCurrency(summary.totalIncome),
      icon: ArrowUpCircle,
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
      description: "Total bruto previsto",
    },
    {
      label: "Despesas",
      value: formatCurrency(summary.totalExpenses),
      icon: ArrowDownCircle,
      color: "text-rose-500",
      bgColor: "bg-rose-500/10",
      description: "Total bruto previsto",
    },
    {
      label: "Saldo",
      value: formatCurrency(summary.balance),
      icon: Wallet,
      color: summary.balance >= 0 ? "text-sky-500" : "text-amber-500",
      bgColor: summary.balance >= 0 ? "bg-sky-500/10" : "bg-amber-500/10",
      description: "Recebido vs Pago",
    },
    {
      label: "Recebido",
      value: formatCurrency(summary.totalReceived),
      icon: CheckCircle2,
      color: "text-emerald-400",
      bgColor: "bg-emerald-400/10",
      description: "Já em conta",
    },
    {
      label: "Pago",
      value: formatCurrency(summary.totalPaid),
      icon: CheckCircle2,
      color: "text-rose-400",
      bgColor: "bg-rose-400/10",
      description: "Contas liquidadas",
    },
    {
      label: "Pendentes",
      value: String(summary.pending),
      icon: Clock,
      color: "text-slate-400",
      bgColor: "bg-slate-400/10",
      description: "Itens em aberto",
    },
  ];

  return (
    <section className="grid gap-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
      {stats.map(({ label, value, icon: Icon, color, bgColor, description }) => (
        <Card
          key={label}
          className="group relative overflow-hidden rounded-2xl border-none bg-card/40 backdrop-blur-xl ring-1 ring-white/10 hover:ring-white/20 transition-all duration-300"
        >
          <div
            className={cn(
              "absolute top-0 right-0 p-3 opacity-10 transition-transform group-hover:scale-110 group-hover:rotate-12",
              color,
            )}
          >
            <Icon size={48} strokeWidth={1} />
          </div>
          <CardContent className="p-5 flex flex-col gap-1">
            <div className="flex items-center gap-2 mb-1">
              <div className={cn("p-1.5 rounded-lg", bgColor)}>
                <Icon size={14} className={color} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">
                {label}
              </span>
            </div>
            <div className="text-xl font-bold tracking-tight text-foreground truncate">{value}</div>
            <p className="text-[10px] text-muted-foreground/50 font-medium">{description}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
