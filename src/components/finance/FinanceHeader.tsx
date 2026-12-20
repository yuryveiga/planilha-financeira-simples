import { Link, useNavigate } from "@tanstack/react-router";
import { useIsMutating, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Download, BarChart3, Copy, Check, Loader2, LogOut, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toMonthInputValue } from "@/lib/finance-utils";
import { supabase } from "@/integrations/supabase/client";

interface FinanceHeaderProps {
  selectedPeriod: string;
  onMonthChange: (value: string) => void;
  onExport: () => void;
  onExportPDF?: () => void;
  onCopyPreviousMonth?: () => void;
  canCopyPreviousMonth?: boolean;
  isCopying?: boolean;
}

export function FinanceHeader({
  selectedPeriod,
  onMonthChange,
  onExport,
  onExportPDF,
  onCopyPreviousMonth,
  canCopyPreviousMonth = false,
  isCopying = false,
}: FinanceHeaderProps) {
  const isMutating = useIsMutating();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [wasMutating, setWasMutating] = useState(false);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  useEffect(() => {
    if (isMutating > 0) {
      setWasMutating(true);
    } else if (wasMutating) {
      setLastSavedAt(new Date());
      setWasMutating(false);
    }
  }, [isMutating, wasMutating]);

  const status =
    isMutating > 0
      ? { icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />, text: "Salvando..." }
      : lastSavedAt
        ? {
            icon: <Check className="h-3.5 w-3.5 text-emerald-500" />,
            text: `Salvo ${lastSavedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`,
          }
        : { icon: <Check className="h-3.5 w-3.5 text-muted-foreground/50" />, text: "Tudo salvo" };

  return (
    <header className="flex flex-col gap-4 border-b pb-4 md:flex-row md:items-end md:justify-between">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold text-foreground">Gerenciador financeiro</h1>
        <p className="text-sm text-muted-foreground">
          Salvamento automático a cada 10 segundos · também ao sair do campo.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:flex-wrap">
        <div className="grid gap-2 sm:min-w-48">
          <Label htmlFor="month-selector">Mês</Label>
          <Input
            id="month-selector"
            type="month"
            value={selectedPeriod ? toMonthInputValue(selectedPeriod) : ""}
            onChange={(event) => onMonthChange(event.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          {canCopyPreviousMonth && onCopyPreviousMonth && (
            <Button onClick={onCopyPreviousMonth} disabled={isCopying} className="gap-1.5">
              {isCopying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              Copiar mês anterior
            </Button>
          )}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-32">
            {status.icon}
            <span>{status.text}</span>
          </div>
        </div>
        <Button asChild variant="outline">
          <Link to="/dashboard">
            <BarChart3 className="h-4 w-4" />
            Dashboard anual
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" disabled={!selectedPeriod}>
              <Download className="h-4 w-4" />
              Exportar
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onExport}>Exportar CSV</DropdownMenuItem>
            {onExportPDF && (
              <DropdownMenuItem onClick={onExportPDF}>PDF</DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" />
          Sair
        </Button>
      </div>
    </header>
  );
}
