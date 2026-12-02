import type { Category } from '../categories/category';
import type { Expense } from './expense';
import { sumAmounts } from './summary';

export interface CategoryTotal {
  category: Category;
  /** Suma completa de los gastos que tienen esta categoría. */
  total: number;
  count: number;
  /** Parte del total del mes, de 0 a 1. Varias pueden sumar más de 1. */
  share: number;
}

export interface CategorySummary {
  /** Cada gasto cuenta una sola vez. */
  monthTotal: number;
  /** De la de mayor gasto a la de menor; si empatan, por nombre. */
  categories: CategoryTotal[];
  /** Hay gastos con varias categorías, así que las categorías suman más que el total. */
  overlaps: boolean;
}

/**
 * Un gasto con varias categorías cuenta completo en cada una de ellas, y una sola
 * vez en el total del mes.
 */
export function summarizeByCategory(expenses: readonly Expense[]): CategorySummary {
  const monthTotal = sumAmounts(expenses);
  const byCategory = new Map<string, { category: Category; total: number; count: number }>();
  for (const { amount, categories } of expenses) {
    for (const category of categories) {
      const entry = byCategory.get(category.id) ?? { category, total: 0, count: 0 };
      entry.total += amount;
      entry.count += 1;
      byCategory.set(category.id, entry);
    }
  }
  const categories = [...byCategory.values()]
    .map((entry) => ({ ...entry, share: monthTotal > 0 ? entry.total / monthTotal : 0 }))
    .sort((a, b) => b.total - a.total || a.category.name.localeCompare(b.category.name, 'es'));
  return {
    monthTotal,
    categories,
    overlaps: expenses.some(({ categories: own }) => own.length > 1),
  };
}

/** "45 %", redondeado; "menos de 1 %" si no llega. */
export function formatShare(share: number): string {
  const percent = Math.round(share * 100);
  if (percent === 0 && share > 0) return 'menos de 1 %';
  return `${percent} %`;
}
