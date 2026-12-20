import { ArrowUpCircle, Clock, Scale, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/finance-utils";
import { cn } from "@/lib/utils";

interface FinanceSummaryProps {
  summary: {
    totalReceived: number;
    totalToPay: number;
    currentBalance: number;
    surplus: number;
  };
}

export function FinanceSummary({ summary }: FinanceSummaryProps) {
  const stats = [
    {
      label: "Entrou",
      value: formatCurrency(summary.totalReceived),
      icon: ArrowUpCircle,
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
      description: "Soma das entradas recebidas",
    },
    {
      label: "Falta pagar",
      value: formatCurrency(summary.totalToPay),
      icon: Clock,
      color: "text-rose-500",
      bgColor: "bg-rose-500/10",
      description: "Soma das despesas não pagas",
    },
    {
      label: "Saldo atual",
      value: formatCurrency(summary.currentBalance),
      icon: Scale,
      color: summary.currentBalance >= 0 ? "text-blue-600" : "text-rose-500",
      bgColor: summary.currentBalance >= 0 ? "bg-blue-600/10" : "bg-rose-500/10",
      description: "Entradas recebidas − valores pagos",
    },
    {
      label: "Sobra prevista",
      value: formatCurrency(summary.surplus),
      icon: Wallet,
      color: summary.surplus >= 0 ? "text-sky-500" : "text-amber-500",
      bgColor: summary.surplus >= 0 ? "bg-sky-500/10" : "bg-amber-500/10",
      description: "Total de entradas − total de despesas",
    },
  ];

  return (
    <section className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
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
