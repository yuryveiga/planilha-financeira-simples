import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatMonthLabel } from "@/lib/finance-utils";

interface MonthNotesProps {
  period: string;
  initialNotes: string;
  initialBudget: number;
  onSave: (notes: string, budget: number) => Promise<void>;
  disabled: boolean;
}

const AUTOSAVE_MS = 10000;

export function MonthNotes({ period, initialNotes, initialBudget, onSave }: MonthNotesProps) {
  const [notes, setNotes] = useState(initialNotes);
  const [budget, setBudget] = useState(initialBudget);
  const notesRef = useRef(notes);
  const budgetRef = useRef(budget);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);
  useEffect(() => {
    budgetRef.current = budget;
  }, [budget]);

  // Sync from server only when no pending edits
  useEffect(() => {
    if (!dirty.current) {
      setNotes(initialNotes);
      setBudget(initialBudget);
    }
  }, [initialNotes, initialBudget]);

  const flush = useCallback(() => {
    if (!dirty.current) return;
    dirty.current = false;
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    void onSave(notesRef.current, budgetRef.current);
  }, [onSave]);

  const schedule = useCallback(() => {
    dirty.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, AUTOSAVE_MS);
  }, [flush]);

  useEffect(() => {
    const onEvent = () => flush();
    window.addEventListener("finance:save", onEvent);
    return () => {
      window.removeEventListener("finance:save", onEvent);
      flush();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [flush]);

  return (
    <Card className="rounded-lg shadow-sm border-none bg-card/50 backdrop-blur-md">
      <CardHeader className="p-4 pb-3">
        <CardTitle className="text-base font-semibold text-foreground capitalize">
          {period ? formatMonthLabel(period) : "Selecione um mês"}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 p-4 pt-0">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="month-budget">Meta de gastos (teto)</Label>
            <Input
              id="month-budget"
              type="number"
              value={budget}
              onChange={(event) => {
                setBudget(Number(event.target.value));
                schedule();
              }}
              onBlur={flush}
              placeholder="Ex: 2000"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="month-notes">Observações do mês</Label>
            <Textarea
              id="month-notes"
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                schedule();
              }}
              onBlur={flush}
              placeholder="Anotações gerais do mês"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
