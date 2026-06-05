import { useState, useEffect, useRef, useCallback } from "react";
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
  SelectValue,
} from "@/components/ui/select";
import {
  isValidDate,
  parseAmount,
  sanitizeText,
  sanitizeNotes,
  FINANCE_CATEGORIES,
} from "@/lib/finance-utils";

interface FinanceTableRowProps {
  entry: any;
  type: "expense" | "income";
  onUpdate: (id: string, partial: any) => void;
  onDelete: (id: string) => void;
}

const AUTOSAVE_MS = 10000;

export function FinanceTableRow({ entry, type, onUpdate, onDelete }: FinanceTableRowProps) {
  const isExpense = type === "expense";
  const dateKey = isExpense ? "due_date" : "entry_date";
  const statusKey = isExpense ? "paid" : "received";

  const [local, setLocal] = useState<any>(entry);
  const localRef = useRef<any>(entry);
  const dirtyFields = useRef<Set<string>>(new Set());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [amountStr, setAmountStr] = useState<string>(String(entry.amount ?? 0));

  useEffect(() => {
    localRef.current = local;
  }, [local]);

  // Sync from server only when there are no pending local changes
  useEffect(() => {
    if (dirtyFields.current.size === 0) {
      setLocal(entry);
      setAmountStr(String(entry.amount ?? 0));
    }
  }, [entry]);

  const flush = useCallback(() => {
    if (dirtyFields.current.size === 0) return;
    const payload: any = {};
    dirtyFields.current.forEach((k) => {
      payload[k] = localRef.current[k];
    });
    dirtyFields.current.clear();
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    onUpdate(entry.id, payload);
  }, [entry.id, onUpdate]);

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, AUTOSAVE_MS);
  }, [flush]);

  const change = (partial: Record<string, any>, immediate = false) => {
    Object.keys(partial).forEach((k) => dirtyFields.current.add(k));
    setLocal((prev: any) => ({ ...prev, ...partial }));
    if (immediate) {
      // run after state flush so localRef is updated
      Object.assign(localRef.current, partial);
      flush();
    } else {
      schedule();
    }
  };

  useEffect(() => {
    const onSave = () => flush();
    window.addEventListener("finance:save", onSave);
    return () => {
      window.removeEventListener("finance:save", onSave);
      flush();
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flush]);

  const inputCls =
    "h-9 text-sm border-none bg-transparent hover:bg-background/60 focus:bg-background rounded-md";

  return (
    <TableRow className="hover:bg-muted/30 transition-colors">
      {!isExpense && (
        <TableCell className="p-2">
          <Input
            type="date"
            value={local[dateKey] ?? ""}
            onChange={(e) =>
              change({ [dateKey]: isValidDate(e.target.value) ? e.target.value : null })
            }
            onBlur={flush}
            className={inputCls}
          />
        </TableCell>
      )}
      <TableCell className="p-2">
        <Input
          value={local.description ?? ""}
          onChange={(e) => change({ description: e.target.value })}
          onBlur={() => {
            const cleaned = sanitizeText(local.description ?? "") || (isExpense ? "Despesa" : "Entrada");
            if (cleaned !== local.description) change({ description: cleaned });
            flush();
          }}
          className={inputCls}
        />
      </TableCell>
      <TableCell className="p-2">
        <Select
          value={local.category ?? "none"}
          onValueChange={(value) => change({ category: value === "none" ? null : value }, true)}
        >
          <SelectTrigger className={inputCls}>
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
          value={amountStr}
          inputMode="decimal"
          onChange={(e) => {
            setAmountStr(e.target.value);
            change({ amount: parseAmount(e.target.value) });
          }}
          onBlur={() => {
            const parsed = parseAmount(amountStr);
            setAmountStr(String(parsed));
            change({ amount: parsed });
            flush();
          }}
          className={inputCls}
        />
      </TableCell>
      {isExpense && (
        <TableCell className="p-2">
          <Input
            type="date"
            value={local[dateKey] ?? ""}
            onChange={(e) =>
              change({ [dateKey]: isValidDate(e.target.value) ? e.target.value : null })
            }
            onBlur={flush}
            className={inputCls}
          />
        </TableCell>
      )}
      <TableCell className="p-2 text-center">
        <Checkbox
          checked={!!local[statusKey]}
          onCheckedChange={(checked) => change({ [statusKey]: checked === true }, true)}
          className="translate-y-1"
        />
      </TableCell>
      <TableCell className="p-2">
        <Input
          value={local.notes ?? ""}
          placeholder="Observação..."
          onChange={(e) => change({ notes: e.target.value })}
          onBlur={() => {
            const cleaned = sanitizeNotes(local.notes ?? "") || null;
            if (cleaned !== local.notes) change({ notes: cleaned });
            flush();
          }}
          className={inputCls}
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
