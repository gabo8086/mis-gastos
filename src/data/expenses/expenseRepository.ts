import type { ExpenseWithCategory, NewExpense } from '../../domain/expenses/expense';
import type { Database } from '../db/database';

interface ExpenseRow {
  id: string;
  amount: number;
  categoryId: string;
  description: string;
  dateMillis: number;
  categoryName: string;
  categoryIcon: string;
}

const NEW_UUID = `
  SELECT lower(
    substr(h, 1, 8) || '-' || substr(h, 9, 4) || '-4' || substr(h, 14, 3) || '-' ||
    substr('89ab', 1 + (abs(random()) % 4), 1) || substr(h, 18, 3) || '-' || substr(h, 21, 12)
  ) AS id
  FROM (SELECT hex(randomblob(16)) AS h)`;

/** Guarda el gasto y devuelve su id (UUID v4). */
export async function insertExpense(db: Database, expense: NewExpense): Promise<string> {
  const row = await db.getFirstAsync<{ id: string }>(NEW_UUID, []);
  if (!row) throw new Error('No se pudo generar el id del gasto.');
  await db.runAsync(
    'INSERT INTO expenses (id, amount, categoryId, description, dateMillis) VALUES (?, ?, ?, ?, ?)',
    [row.id, expense.amount, expense.categoryId, expense.description, expense.dateMillis],
  );
  return row.id;
}

export async function deleteExpense(db: Database, id: string): Promise<void> {
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
}

/** Gastos con `start <= dateMillis < end`, del más reciente al más antiguo. */
export async function listExpensesBetween(
  db: Database,
  start: number,
  end: number,
): Promise<ExpenseWithCategory[]> {
  const rows = await db.getAllAsync<ExpenseRow>(
    `SELECT e.id, e.amount, e.categoryId, e.description, e.dateMillis,
            c.name AS categoryName, c.icon AS categoryIcon
       FROM expenses e
       JOIN categories c ON c.id = e.categoryId
      WHERE e.dateMillis >= ? AND e.dateMillis < ?
      ORDER BY e.dateMillis DESC, e.rowid DESC`,
    [start, end],
  );
  return rows.map(({ categoryName, categoryIcon, ...expense }) => ({
    ...expense,
    category: { id: expense.categoryId, name: categoryName, icon: categoryIcon },
  }));
}
