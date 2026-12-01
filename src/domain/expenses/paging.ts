import type { DayGroup } from './summary';

/**
 * Días completos hasta reunir al menos `minExpenses` gastos. No corta un día a
 * la mitad para que su total siempre corresponda a lo que se ve.
 */
export function takeDays<T>(groups: readonly DayGroup<T>[], minExpenses: number): DayGroup<T>[] {
  const taken: DayGroup<T>[] = [];
  let count = 0;
  for (const group of groups) {
    if (count >= minExpenses) break;
    taken.push(group);
    count += group.expenses.length;
  }
  return taken;
}

export function countExpenses<T>(groups: readonly DayGroup<T>[]): number {
  return groups.reduce((count, { expenses }) => count + expenses.length, 0);
}
