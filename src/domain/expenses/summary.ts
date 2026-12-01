import { daysInMonth, isSameMonth, monthOf, startOfDay, type Month } from '../dates/dates';

interface Amounted {
  amount: number;
}

interface Dated extends Amounted {
  dateMillis: number;
}

export interface DayGroup<T> {
  day: number;
  total: number;
  expenses: T[];
}

export interface MonthSummary {
  total: number;
  count: number;
  dailyAverage: number;
}

export function sumAmounts(expenses: readonly Amounted[]): number {
  return expenses.reduce((total, { amount }) => total + amount, 0);
}

/** Agrupa por día local, del más reciente al más antiguo. */
export function groupByDay<T extends Dated>(expenses: readonly T[]): DayGroup<T>[] {
  const byDay = new Map<number, T[]>();
  for (const expense of expenses) {
    const day = startOfDay(expense.dateMillis);
    const group = byDay.get(day);
    if (group) group.push(expense);
    else byDay.set(day, [expense]);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => b - a)
    .map(([day, group]) => ({ day, total: sumAmounts(group), expenses: group }));
}

/** El promedio del mes en curso divide entre los días transcurridos. */
export function summarizeMonth(
  expenses: readonly Amounted[],
  month: Month,
  now: number,
): MonthSummary {
  const total = sumAmounts(expenses);
  const days = isSameMonth(month, monthOf(now)) ? new Date(now).getDate() : daysInMonth(month);
  return { total, count: expenses.length, dailyAverage: Math.round(total / days) };
}
