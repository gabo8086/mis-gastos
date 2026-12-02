import type { Category } from '../categories/category';
import { isSameCategoryName } from '../categories/categoryName';
import type { Backup, BackupExpense } from './backup';

export interface BackupSummary {
  expenseCount: number;
  categoryCount: number;
  /** `null` si no hay gastos. */
  firstMillis: number | null;
  lastMillis: number | null;
}

export function summarizeBackup({ categories, expenses }: Backup): BackupSummary {
  let firstMillis: number | null = null;
  let lastMillis: number | null = null;
  for (const { dateMillis } of expenses) {
    if (firstMillis === null || dateMillis < firstMillis) firstMillis = dateMillis;
    if (lastMillis === null || dateMillis > lastMillis) lastMillis = dateMillis;
  }
  return {
    expenseCount: expenses.length, categoryCount: categories.length, firstMillis, lastMillis,
  };
}

function plural(count: number, singular: string, pluralForm: string): string {
  const grouped = count.toString().replace(/\B(?=(\d{3})+$)/g, ' ');
  return `${grouped} ${count === 1 ? singular : pluralForm}`;
}

export function countExpenses(count: number): string {
  return plural(count, 'gasto', 'gastos');
}

export function countCategories(count: number): string {
  return plural(count, 'categoría', 'categorías');
}

/** "14/10", o "14/10/2026" con el año. */
export function shortDate(millis: number, withYear: boolean): string {
  const date = new Date(millis);
  const day = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
  return withYear ? `${day}/${date.getFullYear()}` : day;
}

/** "124 gastos del 01/01 al 14/10". */
export function describeExpenses(summary: BackupSummary, now: number): string {
  const { expenseCount, firstMillis, lastMillis } = summary;
  if (firstMillis === null || lastMillis === null) return 'Sin gastos';
  const year = new Date(now).getFullYear();
  const withYear = [firstMillis, lastMillis].some((millis) => new Date(millis).getFullYear() !== year);
  const first = shortDate(firstMillis, withYear);
  const last = shortDate(lastMillis, withYear);
  if (first === last) return `${countExpenses(expenseCount)} del ${first}`;
  return `${countExpenses(expenseCount)} del ${first} al ${last}`;
}

export interface LocalData {
  categories: readonly Category[];
  expenseIds: ReadonlySet<string>;
}

export interface CombinePlan {
  categoriesToAdd: Category[];
  /** Con las categorías ya traducidas a las del dispositivo. */
  expensesToAdd: BackupExpense[];
  /** Gastos del respaldo que ya estaban en el dispositivo. */
  skippedExpenses: number;
}

/**
 * Combina sin duplicar: un gasto o una categoría con el mismo id ya existe y no se
 * toca. Una categoría nueva con el mismo nombre que una del dispositivo se une a esa.
 */
export function planCombine(local: LocalData, backup: Backup): CombinePlan {
  const localIds = new Set(local.categories.map(({ id }) => id));
  const categoryIdMap = new Map<string, string>();
  const categoriesToAdd: Category[] = [];

  for (const category of backup.categories) {
    if (localIds.has(category.id)) {
      categoryIdMap.set(category.id, category.id);
      continue;
    }
    const sameName = [...local.categories, ...categoriesToAdd].find(({ name }) =>
      isSameCategoryName(name, category.name),
    );
    if (sameName) {
      categoryIdMap.set(category.id, sameName.id);
    } else {
      categoriesToAdd.push(category);
      categoryIdMap.set(category.id, category.id);
    }
  }

  const expensesToAdd: BackupExpense[] = [];
  let skippedExpenses = 0;
  for (const expense of backup.expenses) {
    if (local.expenseIds.has(expense.id)) {
      skippedExpenses++;
      continue;
    }
    const categoryIds = [
      ...new Set(expense.categoryIds.map((id) => categoryIdMap.get(id) ?? id)),
    ];
    expensesToAdd.push({ ...expense, categoryIds });
  }

  return { categoriesToAdd, expensesToAdd, skippedExpenses };
}

/** "30 gastos y 2 categorías"; vacío si no hay nada que agregar. */
export function describeAdditions({ expensesToAdd, categoriesToAdd }: CombinePlan): string {
  const parts: string[] = [];
  if (expensesToAdd.length > 0) parts.push(countExpenses(expensesToAdd.length));
  if (categoriesToAdd.length > 0) parts.push(countCategories(categoriesToAdd.length));
  return parts.join(' y ');
}
