import type { Category } from '../../domain/categories/category';
import type { Database } from '../db/database';

/** En orden de creación: un orden estable permite recordar dónde está cada una. */
export function listCategories(db: Database): Promise<Category[]> {
  return db.getAllAsync<Category>('SELECT id, name, icon FROM categories ORDER BY rowid', []);
}
