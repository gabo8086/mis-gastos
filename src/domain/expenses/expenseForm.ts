import { resolveExpenseMillis } from '../dates/dates';
import type { NewExpense } from './expense';

export const MAX_DESCRIPTION_LENGTH = 80;

export interface ExpenseForm {
  amount: number;
  categoryIds: string[];
  /** Inicio del día elegido, en hora local. */
  day: number;
  description: string;
}

export interface ExpenseFormErrors {
  amount?: string;
  categories?: string;
}

export function validateExpenseForm(form: ExpenseForm): ExpenseFormErrors {
  const errors: ExpenseFormErrors = {};
  if (form.amount <= 0) errors.amount = 'Escribe cuánto gastaste';
  if (form.categoryIds.length === 0) errors.categories = 'Elige al menos una categoría';
  return errors;
}

/** Hay algo escrito que se perdería al salir. */
export function hasUnsavedInput(form: ExpenseForm): boolean {
  return form.amount > 0 || form.description.trim() !== '';
}

/** Devuelve el gasto listo para guardar, o `null` si el formulario no es válido. */
export function toNewExpense(form: ExpenseForm, now: number): NewExpense | null {
  const categoryIds = [...new Set(form.categoryIds)];
  if (categoryIds.length === 0 || !Number.isSafeInteger(form.amount) || form.amount <= 0) return null;
  return {
    amount: form.amount,
    categoryIds,
    description: form.description.trim().slice(0, MAX_DESCRIPTION_LENGTH),
    dateMillis: resolveExpenseMillis(form.day, now),
  };
}
