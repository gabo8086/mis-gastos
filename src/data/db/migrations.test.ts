import { createNodeDatabase } from '../../testing/nodeDatabase';
import { listCategories } from '../categories/categoryRepository';
import { listExpensesBetween } from '../expenses/expenseRepository';
import type { Database } from './database';
import { DATABASE_VERSION, INITIAL_CATEGORIES, migrateDatabase } from './migrations';

declare const __dirname: string;
const fs = jest.requireActual<{ readFileSync(path: string, encoding: 'utf8'): string }>('fs');

const initialCategories = INITIAL_CATEGORIES.map(({ id, name }) => ({ id, name }));
const [food, shopping] = INITIAL_CATEGORIES;

async function userVersion(db: Database): Promise<number | undefined> {
  return (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []))?.user_version;
}

/** Sentencias del esquema, sin depender de espacios ni del orden de creación. */
const statements = (sql: string) =>
  sql.split(';').map((statement) =>
    statement.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim(),
  ).filter(Boolean).sort();

async function schemaOf(db: Database): Promise<string[]> {
  const rows = await db.getAllAsync<{ sql: string }>(
    'SELECT sql FROM sqlite_master WHERE sql IS NOT NULL', [],
  );
  return statements(rows.map(({ sql }) => sql).join(';'));
}

const versionedSchema = (version: number) =>
  statements(fs.readFileSync(`${__dirname}/schema/${version}.sql`, 'utf8'));

describe('migrateDatabase', () => {
  let db: ReturnType<typeof createNodeDatabase>;
  beforeEach(() => { db = createNodeDatabase(); });
  afterEach(() => db.close());

  it.each(Array.from({ length: DATABASE_VERSION }, (_, index) => index + 1))(
    'la versión %p crea exactamente el esquema versionado en el repo',
    async (version) => {
      await migrateDatabase(db, version);
      expect(await schemaOf(db)).toEqual(versionedSchema(version));
      expect(await userVersion(db)).toBe(version);
    },
  );

  it('crea las categorías iniciales en orden y con ids únicos', async () => {
    await migrateDatabase(db);
    expect(await listCategories(db)).toEqual(initialCategories);
    expect(new Set(INITIAL_CATEGORIES.map(({ id }) => id)).size).toBe(INITIAL_CATEGORIES.length);
  });

  it('no cambia nada al ejecutarse otra vez', async () => {
    await migrateDatabase(db);
    await db.runAsync("UPDATE categories SET name = 'Súper' WHERE name = 'Compras'", []);
    await migrateDatabase(db);
    const names = (await listCategories(db)).map(({ name }) => name);
    expect(names).toContain('Súper');
    expect(names).toHaveLength(INITIAL_CATEGORIES.length);
  });

  it('deshace todo si la migración falla a la mitad', async () => {
    const runAsync = db.runAsync;
    db.runAsync = async () => { throw new Error('disco lleno'); };
    await expect(migrateDatabase(db)).rejects.toThrow('disco lleno');
    expect(await userVersion(db)).toBe(0);
    expect(await schemaOf(db)).toEqual([]);

    db.runAsync = runAsync;
    await migrateDatabase(db);
    expect(await userVersion(db)).toBe(DATABASE_VERSION);
  });

  it('rechaza una base más nueva sin tocarla', async () => {
    await migrateDatabase(db);
    await db.execAsync('PRAGMA user_version = 99');
    await expect(migrateDatabase(db)).rejects.toThrow('más nueva');
    expect(await listCategories(db)).toHaveLength(INITIAL_CATEGORIES.length);
  });
});

describe('de la versión 1 a la 2', () => {
  let db: ReturnType<typeof createNodeDatabase>;
  beforeEach(async () => {
    db = createNodeDatabase();
    await migrateDatabase(db, 1);
    const insert =
      'INSERT INTO expenses (id, amount, categoryId, description, dateMillis) VALUES (?, ?, ?, ?, ?)';
    await db.runAsync(insert, ['e1', 7200, food.id, 'café', 1000]);
    await db.runAsync(insert, ['e2', 999_999_999, shopping.id, '', 1_796_142_600_123]);
  });
  afterEach(() => db.close());

  it('conserva todos los gastos con su categoría', async () => {
    await migrateDatabase(db);
    expect(await listExpensesBetween(db, 0, Number.MAX_SAFE_INTEGER)).toEqual([
      {
        id: 'e2', amount: 999_999_999, description: '', dateMillis: 1_796_142_600_123,
        categories: [{ id: shopping.id, name: shopping.name }],
      },
      {
        id: 'e1', amount: 7200, description: 'café', dateMillis: 1000,
        categories: [{ id: food.id, name: food.name }],
      },
    ]);
    expect(await db.getAllAsync('PRAGMA foreign_key_check', [])).toEqual([]);
  });

  it('deja la base en la versión 1 si falla, con los gastos intactos', async () => {
    const execAsync = db.execAsync;
    db.execAsync = async (sql) => {
      if (sql.includes('user_version')) throw new Error('disco lleno');
      return execAsync(sql);
    };
    await expect(migrateDatabase(db)).rejects.toThrow('disco lleno');
    expect(await userVersion(db)).toBe(1);
    expect(await schemaOf(db)).toEqual(versionedSchema(1));
    expect(await db.getAllAsync('SELECT id, categoryId FROM expenses ORDER BY id', [])).toEqual([
      { id: 'e1', categoryId: food.id },
      { id: 'e2', categoryId: shopping.id },
    ]);
  });
});

describe('de la versión 2 a la 3', () => {
  let db: ReturnType<typeof createNodeDatabase>;
  beforeEach(async () => {
    db = createNodeDatabase();
    await migrateDatabase(db, 2);
    await db.runAsync(
      'INSERT INTO expenses (id, amount, description, dateMillis) VALUES (?, ?, ?, ?)',
      ['e1', 7200, 'café', 1000],
    );
    await db.runAsync(
      'INSERT INTO expense_categories (expenseId, categoryId) VALUES (?, ?)',
      ['e1', food.id],
    );
  });
  afterEach(() => db.close());

  it('conserva los gastos y empieza sin SINPE detectados', async () => {
    await migrateDatabase(db);
    expect(await userVersion(db)).toBe(3);
    expect((await listExpensesBetween(db, 0, 2000)).map(({ id }) => id)).toEqual(['e1']);
    expect(await db.getAllAsync('SELECT * FROM sinpe_detections', [])).toEqual([]);
  });

  it('al borrar un gasto, su SINPE queda sin enlace en lugar de impedir el borrado', async () => {
    await migrateDatabase(db);
    await db.runAsync(
      `INSERT INTO sinpe_detections (receipt, amount, recipient, dateMillis, status, expenseId)
       VALUES ('r1', 7200, 'A B', 1000, 'added', 'e1')`,
      [],
    );
    await db.runAsync("DELETE FROM expenses WHERE id = 'e1'", []);
    expect(await db.getAllAsync('SELECT receipt, status, expenseId FROM sinpe_detections', []))
      .toEqual([{ receipt: 'r1', status: 'added', expenseId: null }]);
  });
});
