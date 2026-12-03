import type { Database } from './database';

type Migration = (db: Database) => Promise<void>;

/**
 * Categorías que crea la versión 1. Los ids son fijos para que dos dispositivos
 * compartan las mismas categorías al combinar respaldos.
 */
export const INITIAL_CATEGORIES = [
  { id: '5b0f6f0e-0001-4c1a-9a51-6d6973676101', name: 'Comida', icon: '🍽️' },
  { id: '5b0f6f0e-0002-4c1a-9a51-6d6973676102', name: 'Compras', icon: '🛍️' },
  { id: '5b0f6f0e-0003-4c1a-9a51-6d6973676103', name: 'SINPE', icon: '💳' },
  { id: '5b0f6f0e-0004-4c1a-9a51-6d6973676104', name: 'Transporte', icon: '🚌' },
  { id: '5b0f6f0e-0005-4c1a-9a51-6d6973676105', name: 'Servicios', icon: '💡' },
  { id: '5b0f6f0e-0006-4c1a-9a51-6d6973676106', name: 'Salud', icon: '💊' },
  { id: '5b0f6f0e-0007-4c1a-9a51-6d6973676107', name: 'Ocio', icon: '🎉' },
  { id: '5b0f6f0e-0008-4c1a-9a51-6d6973676108', name: 'Otros', icon: '📦' },
] as const;

async function createInitialSchema(db: Database): Promise<void> {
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
  for (const { id, name, icon } of INITIAL_CATEGORIES) {
    await db.runAsync('INSERT INTO categories (id, name, icon) VALUES (?, ?, ?)', [id, name, icon]);
  }
}

/** Permite varias categorías por gasto y quita el ícono de las categorías. */
async function allowManyCategories(db: Database): Promise<void> {
  await db.execAsync(`
    CREATE TABLE expense_categories (
      expenseId TEXT NOT NULL REFERENCES expenses (id) ON DELETE CASCADE,
      categoryId TEXT NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
      PRIMARY KEY (expenseId, categoryId)
    );
    CREATE INDEX index_expense_categories_categoryId ON expense_categories (categoryId);
    INSERT INTO expense_categories (expenseId, categoryId)
      SELECT id, categoryId FROM expenses ORDER BY rowid;
    DROP INDEX index_expenses_categoryId;
    ALTER TABLE expenses DROP COLUMN categoryId;
    ALTER TABLE categories DROP COLUMN icon;
  `);
}

/**
 * Guarda los SINPE que la app encontró en los SMS. El comprobante del banco es la llave,
 * así el mismo SINPE nunca se detecta dos veces. Al aceptarlo se enlaza con su gasto.
 */
async function addSinpeDetections(db: Database): Promise<void> {
  await db.execAsync(`
    CREATE TABLE sinpe_detections (
      receipt TEXT NOT NULL PRIMARY KEY,
      amount INTEGER NOT NULL CHECK (typeof(amount) = 'integer' AND amount > 0),
      recipient TEXT NOT NULL,
      phone TEXT,
      reason TEXT,
      dateMillis INTEGER NOT NULL CHECK (typeof(dateMillis) = 'integer'),
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'added', 'dismissed')),
      expenseId TEXT REFERENCES expenses (id) ON DELETE SET NULL
    );
    CREATE INDEX index_sinpe_detections_status ON sinpe_detections (status, dateMillis);
    CREATE INDEX index_sinpe_detections_expenseId ON sinpe_detections (expenseId);
  `);
}

/**
 * La migración en la posición N lleva la base de la versión N a la N + 1.
 * Las migraciones publicadas no se editan: cada cambio de esquema agrega una.
 */
const MIGRATIONS: readonly Migration[] = [
  createInitialSchema, allowManyCategories, addSinpeDetections,
];

export const DATABASE_VERSION = MIGRATIONS.length;

/** `target` solo se indica en los tests, para partir de una versión anterior. */
export async function migrateDatabase(db: Database, target = DATABASE_VERSION): Promise<void> {
  // SQLite ignora este PRAGMA dentro de una transacción.
  await db.execAsync('PRAGMA foreign_keys = ON');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;
  if (current > DATABASE_VERSION) {
    throw new Error(
      `La base (versión ${current}) es más nueva que la app (versión ${DATABASE_VERSION}).`,
    );
  }

  for (let version = current; version < target; version++) {
    await db.withTransactionAsync(async () => {
      await MIGRATIONS[version](db);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
