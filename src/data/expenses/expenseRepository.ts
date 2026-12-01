import type { Category } from '../../domain/categories/category';
import type { Expense, NewExpense } from '../../domain/expenses/expense';
import type { Database } from '../db/database';
import { newUuid } from '../db/uuid';

type ExpenseRow = Omit<Expense, 'categories'>;

interface ExpenseCategoryRow extends Category {
  expenseId: string;
}

/** Guarda el gasto con sus categorías y devuelve su id. */
export async function insertExpense(db: Database, expense: NewExpense): Promise<string> {
  if (expense.categoryIds.length === 0) throw new Error('El gasto necesita una categoría.');
  const id = await newUuid(db);
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO expenses (id, amount, description, dateMillis) VALUES (?, ?, ?, ?)',
      [id, expense.amount, expense.description, expense.dateMillis],
    );
    for (const categoryId of expense.categoryIds) {
      await db.runAsync(
        'INSERT INTO expense_categories (expenseId, categoryId) VALUES (?, ?)',
        [id, categoryId],
      );
    }
  });
  return id;
}

/** Elimina el gasto; sus vínculos con categorías se eliminan en cascada. */
export async function deleteExpense(db: Database, id: string): Promise<void> {
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
}

/** Gastos con `start <= dateMillis < end`, del más reciente al más antiguo. */
export async function listExpensesBetween(
  db: Database,
  start: number,
  end: number,
): Promise<Expense[]> {
  const rows = await db.getAllAsync<ExpenseRow>(
    `SELECT id, amount, description, dateMillis
       FROM expenses
      WHERE dateMillis >= ? AND dateMillis < ?
      ORDER BY dateMillis DESC, rowid DESC`,
    [start, end],
  );
  const links = await db.getAllAsync<ExpenseCategoryRow>(
    `SELECT ec.expenseId, c.id, c.name
       FROM expense_categories ec
       JOIN expenses e ON e.id = ec.expenseId
       JOIN categories c ON c.id = ec.categoryId
      WHERE e.dateMillis >= ? AND e.dateMillis < ?
      ORDER BY ec.rowid`,
    [start, end],
  );
  const byExpense = new Map<string, Category[]>();
  for (const { expenseId, id, name } of links) {
    const categories = byExpense.get(expenseId) ?? [];
    categories.push({ id, name });
    byExpense.set(expenseId, categories);
  }
  return rows.map((row) => ({ ...row, categories: byExpense.get(row.id) ?? [] }));
}
