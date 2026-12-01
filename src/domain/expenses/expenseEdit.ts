import { startOfDay } from '../dates/dates';
import type { Expense, NewExpense } from './expense';
import { toNewExpense, type ExpenseForm } from './expenseForm';

export function toExpenseForm(expense: Expense): ExpenseForm {
  return {
    amount: expense.amount,
    categoryIds: expense.categories.map(({ id }) => id),
    day: startOfDay(expense.dateMillis),
    description: expense.description,
  };
}

/** Valores del gasto tal como están guardados, para poder restaurarlos. */
export function toNewExpenseValues(expense: Expense): NewExpense {
  const { amount, description, dateMillis, categories } = expense;
  return { amount, description, dateMillis, categoryIds: categories.map(({ id }) => id) };
}

/** El orden de las categorías no cuenta como cambio. */
export function hasChanges(form: ExpenseForm, expense: Expense): boolean {
  const original = toExpenseForm(expense);
  const sorted = (ids: readonly string[]) => [...ids].sort().join();
  return (
    form.amount !== original.amount ||
    form.day !== original.day ||
    form.description.trim() !== original.description ||
    sorted(form.categoryIds) !== sorted(original.categoryIds)
  );
}

/** Como `toNewExpense`, pero conserva la hora original si no se cambió el día. */
export function toEditedExpense(
  form: ExpenseForm,
  expense: Expense,
  now: number,
): NewExpense | null {
  const edited = toNewExpense(form, now);
  if (!edited) return null;
  return form.day === startOfDay(expense.dateMillis)
    ? { ...edited, dateMillis: expense.dateMillis }
    : edited;
}
