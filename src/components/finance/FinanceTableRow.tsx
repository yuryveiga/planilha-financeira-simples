import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  isValidDate, 
  parseAmount, 
  sanitizeText, 
  sanitizeNotes, 
  FINANCE_CATEGORIES 
} from "@/lib/finance-utils";

interface FinanceTableRowProps {
  entry: any;
  type: "expense" | "income";
  onUpdate: (id: string, partial: any) => void;
  onDelete: (id: string) => void;
}

export function FinanceTableRow({ entry, type, onUpdate, onDelete }: FinanceTableRowProps) {
  const isExpense = type === "expense";
  const dateKey = isExpense ? "due_date" : "entry_date";
  const statusKey = isExpense ? "paid" : "received";

  return (
    <TableRow className="hover:bg-muted/30 transition-colors">
      {!isExpense && (
        <TableCell className="p-2">
          <Input 
            type="date" 
            value={entry[dateKey] ?? ""} 
            onChange={(e) => onUpdate(entry.id, { [dateKey]: isValidDate(e.target.value) ? e.target.value : null })} 
            className="h-8 text-xs border-none bg-transparent hover:bg-background/50 focus:bg-background"
          />
        </TableCell>
      )}
      <TableCell className="p-2">
        <Input 
          value={entry.description} 
          onChange={(e) => onUpdate(entry.id, { description: sanitizeText(e.target.value) || (isExpense ? "Despesa" : "Entrada") })} 
          className="h-8 text-xs border-none bg-transparent hover:bg-background/50 focus:bg-background"
        />
      </TableCell>
      <TableCell className="p-2">
        <Select
          value={entry.category ?? ""}
          onValueChange={(value) => onUpdate(entry.id, { category: value || null })}
        >
          <SelectTrigger className="h-8 text-xs border-none bg-transparent hover:bg-background/50 focus:bg-background">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sem categoria</SelectItem>
            {FINANCE_CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell className="p-2">
        <Input 
          value={String(entry.amount)} 
          onChange={(e) => onUpdate(entry.id, { amount: parseAmount(e.target.value) })} 
          className="h-8 text-xs border-none bg-transparent hover:bg-background/50 focus:bg-background"
        />
      </TableCell>
      {isExpense && (
        <TableCell className="p-2">
          <Input 
            type="date" 
            value={entry[dateKey] ?? ""} 
            onChange={(e) => onUpdate(entry.id, { [dateKey]: isValidDate(e.target.value) ? e.target.value : null })} 
            className="h-8 text-xs border-none bg-transparent hover:bg-background/50 focus:bg-background"
          />
        </TableCell>
      )}
      <TableCell className="p-2 text-center">
        <Checkbox 
          checked={entry[statusKey]} 
          onCheckedChange={(checked) => onUpdate(entry.id, { [statusKey]: checked === true })} 
          className="translate-y-1"
        />
      </TableCell>
      <TableCell className="p-2">
        <Input 
          value={entry.notes ?? ""} 
          placeholder="Observação..."
          onChange={(e) => onUpdate(entry.id, { notes: sanitizeNotes(e.target.value) || null })} 
          className="h-8 text-xs border-none bg-transparent hover:bg-background/50 focus:bg-background"
        />
      </TableCell>
      <TableCell className="p-2 text-right">
        <Button 
          type="button" 
          variant="ghost" 
          size="icon" 
          onClick={() => onDelete(entry.id)}
          className="h-8 w-8 text-muted-foreground hover:text-destructive transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </TableCell>
    </TableRow>
  );
}
