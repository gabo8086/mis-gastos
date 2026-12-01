import type { Category, CategoryUsage } from '../../domain/categories/category';
import type { Database } from '../db/database';
import { newUuid } from '../db/uuid';

/** De la más usada a la menos usada; si empatan, en orden de creación. */
export function listCategories(db: Database): Promise<Category[]> {
  return db.getAllAsync<Category>(
    `SELECT c.id, c.name
       FROM categories c
       LEFT JOIN expense_categories ec ON ec.categoryId = c.id
      GROUP BY c.id
      ORDER BY COUNT(ec.expenseId) DESC, c.rowid`,
    [],
  );
}

/** Como `listCategories`, con la cantidad de gastos de cada una. */
export function listCategoryUsage(db: Database): Promise<CategoryUsage[]> {
  return db.getAllAsync<CategoryUsage>(
    `SELECT c.id, c.name, COUNT(ec.expenseId) AS expenseCount
       FROM categories c
       LEFT JOIN expense_categories ec ON ec.categoryId = c.id
      GROUP BY c.id
      ORDER BY expenseCount DESC, c.rowid`,
    [],
  );
}

/** Guarda la categoría y devuelve su id. */
export async function insertCategory(db: Database, name: string): Promise<string> {
  const id = await newUuid(db);
  await db.runAsync('INSERT INTO categories (id, name) VALUES (?, ?)', [id, name]);
  return id;
}

export async function renameCategory(db: Database, id: string, name: string): Promise<void> {
  await db.runAsync('UPDATE categories SET name = ? WHERE id = ?', [name, id]);
}

/**
 * Elimina la categoría y pasa sus gastos a `moveToId`. Sin `moveToId`, falla si
 * la categoría tiene gastos: ningún gasto puede quedar sin categoría.
 */
export async function deleteCategory(
  db: Database,
  id: string,
  moveToId: string | null,
): Promise<void> {
  if (moveToId === id) throw new Error('Una categoría no puede pasarse a sí misma.');
  await db.withTransactionAsync(async () => {
    if (moveToId !== null) {
      // Si el gasto ya tenía la categoría de destino, no se repite.
      await db.runAsync(
        `INSERT OR IGNORE INTO expense_categories (expenseId, categoryId)
         SELECT expenseId, ? FROM expense_categories WHERE categoryId = ? ORDER BY rowid`,
        [moveToId, id],
      );
      await db.runAsync('DELETE FROM expense_categories WHERE categoryId = ?', [id]);
    }
    await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
  });
}
