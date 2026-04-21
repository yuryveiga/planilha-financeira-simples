import { useEffect, useMemo, useState } from "react";
import { Copy, Loader2, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  createExpense,
  createExpenses,
  createFinanceMonth,
  createIncome,
  createIncomes,
  deleteExpense,
  deleteIncome,
  ensureSeedData,
  fetchExpenses,
  fetchFinanceMonths,
  fetchIncomes,
  signInAnonymouslyIfNeeded,
  updateExpense,
  updateFinanceMonth,
  updateIncome,
} from "@/lib/finance-client";
import {
  adjustDateToMonth,
  formatCurrency,
  formatMonthLabel,
  getExpenseSummary,
  isValidDate,
  parseAmount,
  sanitizeNotes,
  sanitizeText,
  toMonthInputValue,
  toMonthStart,
  type FinanceExpense,
  type FinanceIncome,
  type FinanceMonth,
} from "@/lib/finance-utils";

type StatusFilter = "all" | "done" | "pending";

export function FinanceManager() {
  const [userId, setUserId] = useState<string | null>(null);
  const [months, setMonths] = useState<FinanceMonth[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [expenses, setExpenses] = useState<FinanceExpense[]>([]);
  const [incomes, setIncomes] = useState<FinanceIncome[]>([]);
  const [monthNotes, setMonthNotes] = useState("");
  const [expenseQuery, setExpenseQuery] = useState("");
  const [incomeQuery, setIncomeQuery] = useState("");
  const [expenseStatus, setExpenseStatus] = useState<StatusFilter>("all");
  const [incomeStatus, setIncomeStatus] = useState<StatusFilter>("all");
  const [expenseDueDate, setExpenseDueDate] = useState("");
  const [incomeDate, setIncomeDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingNotes, setSavingNotes] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedMonth = useMemo(
    () => months.find((month) => month.period === selectedPeriod) ?? null,
    [months, selectedPeriod],
  );

  const previousMonth = useMemo(() => {
    if (!selectedMonth || months.length <= 1) return null;
    const currentIndex = months.findIndex((m) => m.id === selectedMonth.id);
    return currentIndex > 0 ? months[currentIndex - 1] : null;
  }, [months, selectedMonth]);

  useEffect(() => {
    void bootstrap();
  }, []);

  useEffect(() => {
    if (!selectedMonth) {
      setExpenses([]);
      setIncomes([]);
      return;
    }

    void loadMonthEntries(selectedMonth.id);
    setMonthNotes(selectedMonth.notes ?? "");
  }, [selectedMonth?.id]);

  async function bootstrap() {
    try {
      setLoading(true);
      setError(null);
      const user = await signInAnonymouslyIfNeeded();
      setUserId(user.id);
      await ensureSeedData(user.id);
      const loadedMonths = await fetchFinanceMonths(user.id);
      setMonths(loadedMonths);
      setSelectedPeriod((current) => current || loadedMonths.at(-1)?.period || "");
    } catch (bootstrapError) {
      setError(bootstrapError instanceof Error ? bootstrapError.message : "Erro ao carregar o financeiro.");
    } finally {
      setLoading(false);
    }
  }

  async function loadMonthEntries(monthId: string) {
    try {
      const [loadedExpenses, loadedIncomes] = await Promise.all([
        fetchExpenses(monthId),
        fetchIncomes(monthId),
      ]);
      setExpenses(loadedExpenses);
      setIncomes(loadedIncomes);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Erro ao carregar os lançamentos.");
    }
  }

  async function handleMonthChange(value: string) {
    if (!userId) return;

    const period = toMonthStart(value);
    const existing = months.find((month) => month.period === period);
    if (existing) {
      setSelectedPeriod(existing.period);
      return;
    }

    try {
      const created = await createFinanceMonth({ user_id: userId, period, notes: null });
      const nextMonths = [...months, created].sort((a, b) => a.period.localeCompare(b.period));
      setMonths(nextMonths);
      setSelectedPeriod(created.period);
      setExpenses([]);
      setIncomes([]);
    } catch (monthError) {
      setError(monthError instanceof Error ? monthError.message : "Erro ao criar o mês.");
    }
  }

  async function handleSaveMonthNotes() {
    if (!selectedMonth) return;
    try {
      setSavingNotes(true);
      const updated = await updateFinanceMonth(selectedMonth.id, { notes: sanitizeNotes(monthNotes) || null });
      setMonths((current) => current.map((month) => (month.id === updated.id ? updated : month)));
    } catch (notesError) {
      setError(notesError instanceof Error ? notesError.message : "Erro ao salvar as observações.");
    } finally {
      setSavingNotes(false);
    }
  }

  async function handleAddExpense() {
    if (!userId || !selectedMonth) return;
    try {
      const created = await createExpense({
        user_id: userId,
        month_id: selectedMonth.id,
        description: "Nova despesa",
        amount: 0,
        due_date: selectedMonth.period,
        paid: false,
        notes: null,
        sort_order: expenses.length,
      });
      setExpenses((current) => [...current, created]);
    } catch (entryError) {
      setError(entryError instanceof Error ? entryError.message : "Erro ao criar despesa.");
    }
  }

  async function handleAddIncome() {
    if (!userId || !selectedMonth) return;
    try {
      const created = await createIncome({
        user_id: userId,
        month_id: selectedMonth.id,
        description: "Nova entrada",
        amount: 0,
        entry_date: selectedMonth.period,
        received: false,
        notes: null,
        sort_order: incomes.length,
      });
      setIncomes((current) => [...current, created]);
    } catch (entryError) {
      setError(entryError instanceof Error ? entryError.message : "Erro ao criar entrada.");
    }
  }

  async function handleRepeatPreviousExpenses() {
    if (!userId || !selectedMonth || !previousMonth) return;
    try {
      setLoading(true);
      const prevExpenses = await fetchExpenses(previousMonth.id);
      const newExpenses = prevExpenses.map((exp, index) => ({
        user_id: userId,
        month_id: selectedMonth.id,
        description: exp.description,
        amount: exp.amount,
        due_date: adjustDateToMonth(exp.due_date, selectedMonth.period),
        paid: false,
        notes: exp.notes,
        sort_order: expenses.length + index,
      }));

      if (newExpenses.length > 0) {
        const created = await createExpenses(newExpenses);
        setExpenses((current) => [...current, ...created]);
      }
    } catch (repeatError) {
      setError(repeatError instanceof Error ? repeatError.message : "Erro ao repetir despesas.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRepeatPreviousIncomes() {
    if (!userId || !selectedMonth || !previousMonth) return;
    try {
      setLoading(true);
      const prevIncomes = await fetchIncomes(previousMonth.id);
      const newIncomes = prevIncomes.map((inc, index) => ({
        user_id: userId,
        month_id: selectedMonth.id,
        description: inc.description,
        amount: inc.amount,
        entry_date: adjustDateToMonth(inc.entry_date, selectedMonth.period),
        received: false,
        notes: inc.notes,
        sort_order: incomes.length + index,
      }));

      if (newIncomes.length > 0) {
        const created = await createIncomes(newIncomes);
        setIncomes((current) => [...current, ...created]);
      }
    } catch (repeatError) {
      setError(repeatError instanceof Error ? repeatError.message : "Erro ao repetir entradas.");
    } finally {
      setLoading(false);
    }
  }

  async function patchExpense(id: string, partial: Partial<FinanceExpense>) {
    try {
      const updated = await updateExpense(id, partial);
      setExpenses((current) => current.map((item) => (item.id === id ? updated : item)));
    } catch (patchError) {
      setError(patchError instanceof Error ? patchError.message : "Erro ao salvar despesa.");
    }
  }

  async function patchIncome(id: string, partial: Partial<FinanceIncome>) {
    try {
      const updated = await updateIncome(id, partial);
      setIncomes((current) => current.map((item) => (item.id === id ? updated : item)));
    } catch (patchError) {
      setError(patchError instanceof Error ? patchError.message : "Erro ao salvar entrada.");
    }
  }

  async function handleDeleteExpense(id: string) {
    try {
      await deleteExpense(id);
      setExpenses((current) => current.filter((item) => item.id !== id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Erro ao remover despesa.");
    }
  }

  async function handleDeleteIncome(id: string) {
    try {
      await deleteIncome(id);
      setIncomes((current) => current.filter((item) => item.id !== id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Erro ao remover entrada.");
    }
  }

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((item) => {
        const matchesQuery = item.description.toLowerCase().includes(expenseQuery.toLowerCase());
        const matchesStatus =
          expenseStatus === "all" ||
          (expenseStatus === "done" && item.paid) ||
          (expenseStatus === "pending" && !item.paid);
        const matchesDate = !expenseDueDate || item.due_date === expenseDueDate;
        return matchesQuery && matchesStatus && matchesDate;
      })
      .sort((a, b) => {
        if (!a.due_date && !b.due_date) return a.sort_order - b.sort_order;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        const dateCompare = a.due_date.localeCompare(b.due_date);
        if (dateCompare !== 0) return dateCompare;
        return a.sort_order - b.sort_order;
      });
  }, [expenseDueDate, expenseQuery, expenseStatus, expenses]);

  const filteredIncomes = useMemo(() => {
    return incomes
      .filter((item) => {
        const matchesQuery = item.description.toLowerCase().includes(incomeQuery.toLowerCase());
        const matchesStatus =
          incomeStatus === "all" ||
          (incomeStatus === "done" && item.received) ||
          (incomeStatus === "pending" && !item.received);
        const matchesDate = !incomeDate || item.entry_date === incomeDate;
        return matchesQuery && matchesStatus && matchesDate;
      })
      .sort((a, b) => {
        if (!a.entry_date && !b.entry_date) return a.sort_order - b.sort_order;
        if (!a.entry_date) return 1;
        if (!b.entry_date) return -1;
        const dateCompare = a.entry_date.localeCompare(b.entry_date);
        if (dateCompare !== 0) return dateCompare;
        return a.sort_order - b.sort_order;
      });
  }, [incomeDate, incomeQuery, incomeStatus, incomes]);

  const summary = useMemo(() => getExpenseSummary(expenses, incomes), [expenses, incomes]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
        <header className="flex flex-col gap-4 border-b pb-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold text-foreground">Gerenciador financeiro</h1>
            <p className="text-sm text-muted-foreground">Controle mensal simples, editável e salvo na nuvem.</p>
          </div>

          <div className="grid gap-2 sm:min-w-56">
            <Label htmlFor="month-selector">Mês</Label>
            <Input
              id="month-selector"
              type="month"
              value={selectedPeriod ? toMonthInputValue(selectedPeriod) : ""}
              onChange={(event) => void handleMonthChange(event.target.value)}
            />
          </div>
        </header>

        {error ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        <section className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          {[
            ["Despesas", formatCurrency(summary.totalExpenses)],
            ["Entradas", formatCurrency(summary.totalIncome)],
            ["Pago", formatCurrency(summary.totalPaid)],
            ["Recebido", formatCurrency(summary.totalReceived)],
            ["Saldo", formatCurrency(summary.balance)],
            ["Pendências", String(summary.pending)],
          ].map(([label, value]) => (
            <Card key={label} className="rounded-lg shadow-sm">
              <CardHeader className="space-y-0 p-4 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 text-xl font-semibold text-foreground">{value}</CardContent>
            </Card>
          ))}
        </section>

        <Card className="rounded-lg shadow-sm">
          <CardHeader className="p-4 pb-3">
            <CardTitle className="text-base font-semibold text-foreground">
              {selectedMonth ? formatMonthLabel(selectedMonth.period) : "Selecione um mês"}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 p-4 pt-0">
            <Label htmlFor="month-notes">Observações do mês</Label>
            <Textarea
              id="month-notes"
              value={monthNotes}
              onChange={(event) => setMonthNotes(event.target.value)}
              placeholder="Anotações gerais do mês"
            />
            <div>
              <Button type="button" onClick={() => void handleSaveMonthNotes()} disabled={savingNotes || !selectedMonth}>
                {savingNotes ? "Salvando..." : "Salvar observações"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <section className="grid gap-6 xl:grid-cols-2">
          <Card className="rounded-lg shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between gap-3 p-4 pb-3">
              <CardTitle className="text-base font-semibold">Despesas</CardTitle>
              <div className="flex gap-2">
                {previousMonth && (
                  <Button type="button" variant="outline" size="sm" onClick={() => void handleRepeatPreviousExpenses()}>
                    <Copy className="h-4 w-4" />
                    Repetir Mês Anterior
                  </Button>
                )}
                <Button type="button" size="sm" onClick={() => void handleAddExpense()}>
                  <Plus className="h-4 w-4" />
                  Adicionar
                </Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 p-4 pt-0">
              <div className="grid gap-3 md:grid-cols-3">
                <Input value={expenseQuery} onChange={(e) => setExpenseQuery(e.target.value)} placeholder="Filtrar por descrição" />
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={expenseStatus}
                  onChange={(e) => setExpenseStatus(e.target.value as StatusFilter)}
                >
                  <option value="all">Todos</option>
                  <option value="pending">Pendentes</option>
                  <option value="done">Pagos</option>
                </select>
                <Input type="date" value={expenseDueDate} onChange={(e) => setExpenseDueDate(e.target.value)} />
              </div>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Descrição</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Pago</TableHead>
                      <TableHead>Obs.</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredExpenses.map((expense) => (
                      <TableRow key={expense.id}>
                        <TableCell><Input value={expense.description} onChange={(e) => void patchExpense(expense.id, { description: sanitizeText(e.target.value) || "Despesa" })} /></TableCell>
                        <TableCell><Input value={String(expense.amount)} onChange={(e) => void patchExpense(expense.id, { amount: parseAmount(e.target.value) })} /></TableCell>
                        <TableCell><Input type="date" value={expense.due_date ?? ""} onChange={(e) => void patchExpense(expense.id, { due_date: isValidDate(e.target.value) ? e.target.value : null })} /></TableCell>
                        <TableCell><Checkbox checked={expense.paid} onCheckedChange={(checked) => void patchExpense(expense.id, { paid: checked === true })} /></TableCell>
                        <TableCell><Input value={expense.notes ?? ""} onChange={(e) => void patchExpense(expense.id, { notes: sanitizeNotes(e.target.value) || null })} /></TableCell>
                        <TableCell>
                          <Button type="button" variant="ghost" size="icon" onClick={() => void handleDeleteExpense(expense.id)}>
                            <Trash2 />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-lg shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between gap-3 p-4 pb-3">
              <CardTitle className="text-base font-semibold">Entradas</CardTitle>
              <div className="flex gap-2">
                {previousMonth && (
                  <Button type="button" variant="outline" size="sm" onClick={() => void handleRepeatPreviousIncomes()}>
                    <Copy className="h-4 w-4" />
                    Repetir Mês Anterior
                  </Button>
                )}
                <Button type="button" size="sm" onClick={() => void handleAddIncome()}>
                  <Plus className="h-4 w-4" />
                  Adicionar
                </Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 p-4 pt-0">
              <div className="grid gap-3 md:grid-cols-3">
                <Input value={incomeQuery} onChange={(e) => setIncomeQuery(e.target.value)} placeholder="Filtrar por descrição" />
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={incomeStatus}
                  onChange={(e) => setIncomeStatus(e.target.value as StatusFilter)}
                >
                  <option value="all">Todos</option>
                  <option value="pending">Pendentes</option>
                  <option value="done">Recebidos</option>
                </select>
                <Input type="date" value={incomeDate} onChange={(e) => setIncomeDate(e.target.value)} />
              </div>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Descrição</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Recebido</TableHead>
                      <TableHead>Obs.</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredIncomes.map((income) => (
                      <TableRow key={income.id}>
                        <TableCell><Input type="date" value={income.entry_date ?? ""} onChange={(e) => void patchIncome(income.id, { entry_date: isValidDate(e.target.value) ? e.target.value : null })} /></TableCell>
                        <TableCell><Input value={income.description} onChange={(e) => void patchIncome(income.id, { description: sanitizeText(e.target.value) || "Entrada" })} /></TableCell>
                        <TableCell><Input value={String(income.amount)} onChange={(e) => void patchIncome(income.id, { amount: parseAmount(e.target.value) })} /></TableCell>
                        <TableCell><Checkbox checked={income.received} onCheckedChange={(checked) => void patchIncome(income.id, { received: checked === true })} /></TableCell>
                        <TableCell><Input value={income.notes ?? ""} onChange={(e) => void patchIncome(income.id, { notes: sanitizeNotes(e.target.value) || null })} /></TableCell>
                        <TableCell>
                          <Button type="button" variant="ghost" size="icon" onClick={() => void handleDeleteIncome(income.id)}>
                            <Trash2 />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}