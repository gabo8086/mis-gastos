import type { Database } from './database';
import { DEFAULT_CATEGORIES } from '../categories/defaultCategories';

type Migration = (db: Database) => Promise<void>;

/**
 * La migración en la posición N lleva la base de la versión N a la N + 1.
 * Las migraciones publicadas no se editan: cada cambio de esquema agrega una.
 */
const MIGRATIONS: readonly Migration[] = [
  async (db) => {
    await db.execAsync(`
      CREATE TABLE categories (
        id TEXT NOT NULL PRIMARY KEY,
        name TEXT NOT NULL,
        icon TEXT NOT NULL
      );
      CREATE TABLE expenses (
        id TEXT NOT NULL PRIMARY KEY,
        amount INTEGER NOT NULL CHECK (typeof(amount) = 'integer' AND amount > 0),
        categoryId TEXT NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
        description TEXT NOT NULL,
        dateMillis INTEGER NOT NULL CHECK (typeof(dateMillis) = 'integer')
      );
      CREATE INDEX index_expenses_categoryId ON expenses (categoryId);
      CREATE INDEX index_expenses_dateMillis ON expenses (dateMillis);
    `);
    for (const { id, name, icon } of DEFAULT_CATEGORIES) {
      await db.runAsync('INSERT INTO categories (id, name, icon) VALUES (?, ?, ?)', [id, name, icon]);
    }
  },
];

export const DATABASE_VERSION = MIGRATIONS.length;

export async function migrateDatabase(db: Database): Promise<void> {
  // SQLite ignora este PRAGMA dentro de una transacción.
  await db.execAsync('PRAGMA foreign_keys = ON');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;
  if (current > DATABASE_VERSION) {
    throw new Error(
      `La base (versión ${current}) es más nueva que la app (versión ${DATABASE_VERSION}).`,
    );
  }

  for (let version = current; version < DATABASE_VERSION; version++) {
    await db.withTransactionAsync(async () => {
      await MIGRATIONS[version](db);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
