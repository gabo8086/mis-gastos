import { createNodeDatabase } from '../../testing/nodeDatabase';
import { DEFAULT_CATEGORIES } from '../categories/defaultCategories';
import { listCategories } from '../categories/categoryRepository';
import type { Database } from './database';
import { DATABASE_VERSION, migrateDatabase } from './migrations';

declare const __dirname: string;
const fs = jest.requireActual<{ readFileSync(path: string, encoding: 'utf8'): string }>('fs');

async function userVersion(db: Database): Promise<number | undefined> {
  return (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []))?.user_version;
}

const normalize = (sql: string) => sql.replace(/\s+/g, ' ').trim();

describe('migrateDatabase', () => {
  let db: ReturnType<typeof createNodeDatabase>;
  beforeEach(() => { db = createNodeDatabase(); });
  afterEach(() => db.close());

  it('crea exactamente el esquema versionado en el repo', async () => {
    await migrateDatabase(db);
    const rows = await db.getAllAsync<{ sql: string }>(
      'SELECT sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY rowid', [],
    );
    const expected = fs.readFileSync(`${__dirname}/schema/${DATABASE_VERSION}.sql`, 'utf8');
    expect(normalize(rows.map(({ sql }) => `${sql};`).join(' '))).toBe(normalize(expected));
    expect(await userVersion(db)).toBe(DATABASE_VERSION);
  });

  it('crea las categorías iniciales en orden y con ids únicos', async () => {
    await migrateDatabase(db);
    expect(await listCategories(db)).toEqual(DEFAULT_CATEGORIES);
    expect(new Set(DEFAULT_CATEGORIES.map(({ id }) => id)).size).toBe(DEFAULT_CATEGORIES.length);
  });

  it('no cambia nada al ejecutarse otra vez', async () => {
    await migrateDatabase(db);
    await db.runAsync("UPDATE categories SET name = 'Súper' WHERE name = 'Compras'", []);
    await migrateDatabase(db);
    const names = (await listCategories(db)).map(({ name }) => name);
    expect(names).toContain('Súper');
    expect(names).toHaveLength(DEFAULT_CATEGORIES.length);
  });

  it('deshace todo si la migración falla a la mitad', async () => {
    const runAsync = db.runAsync;
    db.runAsync = async () => { throw new Error('disco lleno'); };
    await expect(migrateDatabase(db)).rejects.toThrow('disco lleno');
    expect(await userVersion(db)).toBe(0);
    expect(await db.getAllAsync('SELECT name FROM sqlite_master', [])).toEqual([]);

    db.runAsync = runAsync;
    await migrateDatabase(db);
    expect(await userVersion(db)).toBe(DATABASE_VERSION);
  });

  it('rechaza una base más nueva sin tocarla', async () => {
    await migrateDatabase(db);
    await db.execAsync('PRAGMA user_version = 99');
    await expect(migrateDatabase(db)).rejects.toThrow('más nueva');
    expect(await listCategories(db)).toHaveLength(DEFAULT_CATEGORIES.length);
  });
});
