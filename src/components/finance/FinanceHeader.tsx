import { Link } from "@tanstack/react-router";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Download, BarChart3 } from "lucide-react";
import { toMonthInputValue } from "@/lib/finance-utils";

interface FinanceHeaderProps {
  selectedPeriod: string;
  onMonthChange: (value: string) => void;
  onExport: () => void;
}

export function FinanceHeader({ selectedPeriod, onMonthChange, onExport }: FinanceHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b pb-4 md:flex-row md:items-end md:justify-between">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold text-foreground">Gerenciador financeiro</h1>
        <p className="text-sm text-muted-foreground">Controle mensal simples, editável e salvo na nuvem.</p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="grid gap-2 sm:min-w-56">
          <Label htmlFor="month-selector">Mês</Label>
          <Input
            id="month-selector"
            type="month"
            value={selectedPeriod ? toMonthInputValue(selectedPeriod) : ""}
            onChange={(event) => onMonthChange(event.target.value)}
          />
        </div>
        <Button asChild variant="outline">
          <Link to="/dashboard">
            <BarChart3 className="h-4 w-4" />
            Dashboard anual
          </Link>
        </Button>
        <Button variant="outline" onClick={onExport} disabled={!selectedPeriod}>
          <Download className="h-4 w-4" />
          Exportar
        </Button>
      </div>
    </header>
  );
}
