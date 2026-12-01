import type { Category } from '../../domain/categories/category';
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

/** Guarda la categoría y devuelve su id. */
export async function insertCategory(db: Database, name: string): Promise<string> {
  const id = await newUuid(db);
  await db.runAsync('INSERT INTO categories (id, name) VALUES (?, ?)', [id, name]);
  return id;
}
