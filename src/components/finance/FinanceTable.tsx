import { Copy, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { isValidDate, parseAmount, sanitizeText, sanitizeNotes } from "@/lib/finance-utils";

interface Entry {
  id: string;
  description: string;
  amount: number;
  notes?: string | null;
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
  const dateKey = isExpense ? "due_date" : "entry_date";
  const statusKey = isExpense ? "paid" : "received";

  return (
    <Card className="rounded-lg shadow-sm border-none bg-card/50 backdrop-blur-md">
      <CardHeader className="flex flex-row items-center justify-between gap-3 p-4 pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <div className="flex gap-2">
          {hasPreviousMonth && onRepeatPrevious && (
            <Button type="button" variant="outline" size="sm" onClick={onRepeatPrevious}>
              <Copy className="h-4 w-4" />
              Repetir Mês Anterior
            </Button>
          )}
          <Button type="button" size="sm" onClick={onAdd}>
            <Plus className="h-4 w-4" />
            Adicionar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid gap-3 p-4 pt-0">
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                {isExpense ? null : <TableHead>Data</TableHead>}
                <TableHead>Descrição</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Valor</TableHead>
                {isExpense ? <TableHead>Vencimento</TableHead> : null}
                <TableHead>{isExpense ? "Pago" : "Recebido"}</TableHead>
                <TableHead>Obs.</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  {!isExpense && (
                    <TableCell>
                      <Input 
                        type="date" 
                        value={entry[dateKey] ?? ""} 
                        onChange={(e) => onUpdate(entry.id, { [dateKey]: isValidDate(e.target.value) ? e.target.value : null } as any)} 
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <Input 
                      value={entry.description} 
                      onChange={(e) => onUpdate(entry.id, { description: sanitizeText(e.target.value) || (isExpense ? "Despesa" : "Entrada") } as any)} 
                    />
                  </TableCell>
                  <TableCell>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      value={entry.category ?? ""}
                      onChange={(e) => onUpdate(entry.id, { category: e.target.value || null } as any)}
                    >
                      <option value="">Sem categoria</option>
                      <option value="Alimentação">Alimentação</option>
                      <option value="Transporte">Transporte</option>
                      <option value="Lazer">Lazer</option>
                      <option value="Aluguel">Aluguel</option>
                      <option value="Saúde">Saúde</option>
                      <option value="Educação">Educação</option>
                      <option value="Trabalho">Trabalho</option>
                      <option value="Outros">Outros</option>
                    </select>
                  </TableCell>
                  <TableCell>
                    <Input 
                      value={String(entry.amount)} 
                      onChange={(e) => onUpdate(entry.id, { amount: parseAmount(e.target.value) } as any)} 
                    />
                  </TableCell>
                  {isExpense && (
                    <TableCell>
                      <Input 
                        type="date" 
                        value={entry[dateKey] ?? ""} 
                        onChange={(e) => onUpdate(entry.id, { [dateKey]: isValidDate(e.target.value) ? e.target.value : null } as any)} 
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <Checkbox 
                      checked={entry[statusKey]} 
                      onCheckedChange={(checked) => onUpdate(entry.id, { [statusKey]: checked === true } as any)} 
                    />
                  </TableCell>
                  <TableCell>
                    <Input 
                      value={entry.notes ?? ""} 
                      onChange={(e) => onUpdate(entry.id, { notes: sanitizeNotes(e.target.value) || null } as any)} 
                    />
                  </TableCell>
                  <TableCell>
                    <Button type="button" variant="ghost" size="icon" onClick={() => onDelete(entry.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
