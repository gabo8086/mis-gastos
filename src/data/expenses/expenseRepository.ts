import type { Category } from '../../domain/categories/category';
import type { Expense, NewExpense } from '../../domain/expenses/expense';
import type { Database, SqlValue } from '../db/database';
import { newUuid } from '../db/uuid';

type ExpenseRow = Omit<Expense, 'categories'>;

interface ExpenseCategoryRow extends Category {
  expenseId: string;
}

function assertHasCategory(expense: NewExpense): void {
  if (expense.categoryIds.length === 0) throw new Error('El gasto necesita una categoría.');
}

async function linkCategories(db: Database, id: string, categoryIds: string[]): Promise<void> {
  for (const categoryId of categoryIds) {
    await db.runAsync(
      'INSERT INTO expense_categories (expenseId, categoryId) VALUES (?, ?)',
      [id, categoryId],
    );
  }
}

/** Guarda el gasto con sus categorías y devuelve su id. */
export async function insertExpense(db: Database, expense: NewExpense): Promise<string> {
  assertHasCategory(expense);
  let id = '';
  await db.withTransactionAsync(async () => {
    id = await insertExpenseInTransaction(db, expense);
  });
  return id;
}

/** Como `insertExpense`, para usar dentro de una transacción que ya está abierta. */
export async function insertExpenseInTransaction(db: Database, expense: NewExpense): Promise<string> {
  assertHasCategory(expense);
  const id = await newUuid(db);
  await db.runAsync(
    'INSERT INTO expenses (id, amount, description, dateMillis) VALUES (?, ?, ?, ?)',
    [id, expense.amount, expense.description, expense.dateMillis],
  );
  await linkCategories(db, id, expense.categoryIds);
  return id;
}

/** Reemplaza los valores y las categorías del gasto. Falla si ya no existe. */
export async function updateExpense(db: Database, id: string, expense: NewExpense): Promise<void> {
  assertHasCategory(expense);
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE expenses SET amount = ?, description = ?, dateMillis = ? WHERE id = ?',
      [expense.amount, expense.description, expense.dateMillis, id],
    );
    await db.runAsync('DELETE FROM expense_categories WHERE expenseId = ?', [id]);
    await linkCategories(db, id, expense.categoryIds);
  });
}

/** Elimina el gasto; sus vínculos con categorías se eliminan en cascada. */
export async function deleteExpense(db: Database, id: string): Promise<void> {
  await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
}

export async function getExpense(db: Database, id: string): Promise<Expense | null> {
  const [expense] = await selectExpenses(db, 'e.id = ?', [id]);
  return expense ?? null;
}

/** Gastos con `start <= dateMillis < end`, del más reciente al más antiguo. */
export function listExpensesBetween(db: Database, start: number, end: number): Promise<Expense[]> {
  return selectExpenses(db, 'e.dateMillis >= ? AND e.dateMillis < ?', [start, end]);
}

/** `condition` es SQL fijo del código; los valores siempre van en `params`. */
async function selectExpenses(
  db: Database,
  condition: string,
  params: SqlValue[],
): Promise<Expense[]> {
  const rows = await db.getAllAsync<ExpenseRow>(
    `SELECT e.id, e.amount, e.description, e.dateMillis
       FROM expenses e
      WHERE ${condition}
      ORDER BY e.dateMillis DESC, e.rowid DESC`,
    params,
  );
  const links = await db.getAllAsync<ExpenseCategoryRow>(
    `SELECT ec.expenseId, c.id, c.name
       FROM expense_categories ec
       JOIN expenses e ON e.id = ec.expenseId
       JOIN categories c ON c.id = ec.categoryId
      WHERE ${condition}
      ORDER BY ec.rowid`,
    params,
  );
  const byExpense = new Map<string, Category[]>();
  for (const { expenseId, id, name } of links) {
    const categories = byExpense.get(expenseId) ?? [];
    categories.push({ id, name });
    byExpense.set(expenseId, categories);
  }
  return rows.map((row) => ({ ...row, categories: byExpense.get(row.id) ?? [] }));
}
