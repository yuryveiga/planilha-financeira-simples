import { Copy, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FinanceTableRow } from "./FinanceTableRow";

interface Entry {
  id: string;
  description: string;
  amount: number;
  notes?: string | null;
  category?: string | null;
  [key: string]: any;
}

interface FinanceTableProps<T extends Entry> {
  title: string;
  entries: T[];
  onAdd: () => void;
  onUpdate: (id: string, partial: Partial<T>) => void;
  onDelete: (id: string) => void;
  onRepeatPrevious?: () => void;
  hasPreviousMonth: boolean;
  type: "expense" | "income";
}

export function FinanceTable<T extends Entry>({
  title,
  entries,
  onAdd,
  onUpdate,
  onDelete,
  onRepeatPrevious,
  hasPreviousMonth,
  type,
}: FinanceTableProps<T>) {
  const isExpense = type === "expense";

  return (
    <Card className="rounded-xl shadow-sm border-none bg-card/40 backdrop-blur-xl ring-1 ring-white/10 overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between gap-3 p-5 pb-4 bg-white/5">
        <CardTitle className="text-base font-bold tracking-tight">{title}</CardTitle>
        <div className="flex gap-2">
          {hasPreviousMonth && onRepeatPrevious && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRepeatPrevious}
              className="h-8 text-xs font-medium bg-white/5 hover:bg-white/10 border-white/10"
            >
              <Copy className="h-3.5 w-3.5 mr-1.5 opacity-70" />
              Importar Mês Anterior
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={onAdd}
            className="h-8 text-xs font-semibold bg-primary/90 hover:bg-primary shadow-lg shadow-primary/20"
          >
            <Plus className="h-4 w-4 mr-1" />
            Novo
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-white/5 pointer-events-none">
              <TableRow className="hover:bg-transparent border-white/5">
                {!isExpense && (
                  <TableHead className="text-[10px] uppercase tracking-wider font-bold h-10">
                    Data
                  </TableHead>
                )}
                <TableHead className="text-[10px] uppercase tracking-wider font-bold h-10">
                  Descrição
                </TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-bold h-10">
                  Categoria
                </TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-bold h-10">
                  Valor
                </TableHead>
                {isExpense && (
                  <TableHead className="text-[10px] uppercase tracking-wider font-bold h-10">
                    Vencimento
                  </TableHead>
                )}
                <TableHead className="text-[10px] uppercase tracking-wider font-bold h-10 text-center">
                  {isExpense ? "Pago" : "Recebido"}
                </TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-bold h-10">
                  Obs.
                </TableHead>
                <TableHead className="w-10 h-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="h-24 text-center text-muted-foreground/50 text-sm italic"
                  >
                    Nenhum registro encontrado
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => (
                  <FinanceTableRow
                    key={entry.id}
                    entry={entry}
                    type={type}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                  />
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
