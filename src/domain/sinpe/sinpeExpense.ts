import { startOfDay } from '../dates/dates';
import type { NewExpense } from '../expenses/expense';
import { toNewExpense, type ExpenseForm } from '../expenses/expenseForm';
import { sinpeDescription, type SinpeDetection } from './bcrSms';

/** Formulario ya lleno con lo que dice el banco. */
export function toSinpeForm(detection: SinpeDetection, categoryIds: readonly string[]): ExpenseForm {
  return {
    amount: detection.amount,
    categoryIds: [...categoryIds],
    day: startOfDay(detection.dateMillis),
    description: sinpeDescription(detection),
  };
}

/** Conserva la hora del SINPE si no se cambió el día. */
export function toSinpeExpense(
  form: ExpenseForm,
  detection: SinpeDetection,
  now: number,
): NewExpense | null {
  const expense = toNewExpense(form, now);
  if (!expense) return null;
  return form.day === startOfDay(detection.dateMillis)
    ? { ...expense, dateMillis: detection.dateMillis }
    : expense;
}
