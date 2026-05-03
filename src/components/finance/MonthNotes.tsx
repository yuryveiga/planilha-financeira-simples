import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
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

export function MonthNotes({ period, initialNotes, initialBudget, onSave, disabled }: MonthNotesProps) {
  const [notes, setNotes] = useState(initialNotes);
  const [budget, setBudget] = useState(initialBudget);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setNotes(initialNotes);
    setBudget(initialBudget);
  }, [initialNotes, initialBudget]);

  const handleSave = async () => {
    setIsSaving(true);
    await onSave(notes, budget);
    setIsSaving(false);
  };

  return (
    <Card className="rounded-lg shadow-sm border-none bg-card/50 backdrop-blur-md">
      <CardHeader className="p-4 pb-3">
        <CardTitle className="text-base font-semibold text-foreground">
          {period ? formatMonthLabel(period) : "Selecione um mês"}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 p-4 pt-0">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="month-budget">Meta de Gastos (Teto)</Label>
            <Input
              id="month-budget"
              type="number"
              value={budget}
              onChange={(event) => setBudget(Number(event.target.value))}
              placeholder="Ex: 2000"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="month-notes">Observações do mês</Label>
            <Textarea
              id="month-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Anotações gerais do mês"
            />
          </div>
        </div>
        <div>
          <Button 
            type="button" 
            onClick={handleSave} 
            disabled={disabled || isSaving}
          >
            {isSaving ? "Salvando..." : "Salvar Configurações"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
