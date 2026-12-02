import type { Category } from '../../domain/categories/category';
import type { Backup, BackupExpense } from '../../domain/backup/backup';
import type { CombinePlan, LocalData } from '../../domain/backup/importPlan';
import type { Database } from '../db/database';

interface ExpenseRow {
  id: string;
  amount: number;
  description: string;
  dateMillis: number;
}

export interface BackupData {
  categories: Category[];
  expenses: BackupExpense[];
}

/** Todo lo que va en el respaldo: categorías en orden de creación y gastos por fecha. */
export async function readBackupData(db: Database): Promise<BackupData> {
  const categories = await db.getAllAsync<Category>(
    'SELECT id, name FROM categories ORDER BY rowid',
    [],
  );
  const rows = await db.getAllAsync<ExpenseRow>(
    'SELECT id, amount, description, dateMillis FROM expenses ORDER BY dateMillis, rowid',
    [],
  );
  const links = await db.getAllAsync<{ expenseId: string; categoryId: string }>(
    'SELECT expenseId, categoryId FROM expense_categories ORDER BY rowid',
    [],
  );
  const byExpense = new Map<string, string[]>();
  for (const { expenseId, categoryId } of links) {
    const ids = byExpense.get(expenseId) ?? [];
    ids.push(categoryId);
    byExpense.set(expenseId, ids);
  }
  return {
    categories,
    expenses: rows.map((row) => ({ ...row, categoryIds: byExpense.get(row.id) ?? [] })),
  };
}

/** Lo que hace falta para saber qué del respaldo ya está en el dispositivo. */
export async function readLocalData(db: Database): Promise<LocalData> {
  const categories = await db.getAllAsync<Category>(
    'SELECT id, name FROM categories ORDER BY rowid',
    [],
  );
  const expenses = await db.getAllAsync<{ id: string }>('SELECT id FROM expenses', []);
  return { categories, expenseIds: new Set(expenses.map(({ id }) => id)) };
}

async function insertAll(
  db: Database,
  categories: readonly Category[],
  expenses: readonly BackupExpense[],
): Promise<void> {
  for (const { id, name } of categories) {
    await db.runAsync('INSERT INTO categories (id, name) VALUES (?, ?)', [id, name]);
  }
  for (const { id, amount, categoryIds, description, dateMillis } of expenses) {
    await db.runAsync(
      'INSERT INTO expenses (id, amount, description, dateMillis) VALUES (?, ?, ?, ?)',
      [id, amount, description, dateMillis],
    );
    for (const categoryId of categoryIds) {
      await db.runAsync(
        'INSERT INTO expense_categories (expenseId, categoryId) VALUES (?, ?)',
        [id, categoryId],
      );
    }
  }
}

/** Agrega lo que falta. Si algo falla, no se agrega nada. */
export async function combineBackup(db: Database, plan: CombinePlan): Promise<void> {
  await db.withTransactionAsync(() => insertAll(db, plan.categoriesToAdd, plan.expensesToAdd));
}

/** Borra todos los gastos y categorías y deja los del respaldo. Si algo falla, no cambia nada. */
export async function replaceWithBackup(db: Database, backup: Backup): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM expense_categories', []);
    await db.runAsync('DELETE FROM expenses', []);
    await db.runAsync('DELETE FROM categories', []);
    await insertAll(db, backup.categories, backup.expenses);
  });
}
