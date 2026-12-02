import { createBackup, parseBackup, serializeBackup, type Backup } from '../../domain/backup/backup';
import { planCombine } from '../../domain/backup/importPlan';
import { createNodeDatabase } from '../../testing/nodeDatabase';
import { insertCategory, listCategories } from '../categories/categoryRepository';
import { INITIAL_CATEGORIES, migrateDatabase } from '../db/migrations';
import { insertExpense, listExpensesBetween } from '../expenses/expenseRepository';
import {
  combineBackup, readBackupData, readLocalData, replaceWithBackup,
} from './backupRepository';

const [food, shopping] = INITIAL_CATEGORIES;
const now = Date.UTC(2026, 11, 1, 16);

describe('backupRepository', () => {
  let db: ReturnType<typeof createNodeDatabase>;
  beforeEach(async () => {
    db = createNodeDatabase();
    await migrateDatabase(db);
  });
  afterEach(() => db.close());

  const spend = (amount: number, categoryIds: string[], dateMillis: number, description = '') =>
    insertExpense(db, { amount, categoryIds, description, dateMillis });

  async function exportBackup(): Promise<Backup> {
    const { categories, expenses } = await readBackupData(db);
    const parsed = parseBackup(serializeBackup(createBackup(categories, expenses, now)));
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.backup;
  }

  it('exporta todas las categorías y los gastos con sus categorías', async () => {
    const pets = await insertCategory(db, 'Mascotas');
    const id = await spend(7200, [shopping.id, food.id], 2000, 'Almuerzo');
    await spend(500, [food.id], 1000);

    const backup = await exportBackup();
    expect(backup.categories).toHaveLength(INITIAL_CATEGORIES.length + 1);
    expect(backup.categories.at(-1)).toEqual({ id: pets, name: 'Mascotas' });
    expect(backup.expenses.map(({ dateMillis }) => dateMillis)).toEqual([1000, 2000]);
    expect(backup.expenses[1]).toEqual({
      id, amount: 7200, categoryIds: [shopping.id, food.id], description: 'Almuerzo', dateMillis: 2000,
    });
  });

  it('reemplazar deja exactamente lo que había al exportar', async () => {
    await insertCategory(db, 'Mascotas');
    await spend(7200, [shopping.id, food.id], 2000, 'Almuerzo');
    const backup = await exportBackup();

    const other = createNodeDatabase();
    await migrateDatabase(other);
    await insertExpense(other, { amount: 1, categoryIds: [food.id], description: 'viejo', dateMillis: 5 });
    await replaceWithBackup(other, backup);

    expect(await readBackupData(other)).toEqual(await readBackupData(db));
    other.close();
  });

  it('combinar dos veces el mismo respaldo no duplica nada', async () => {
    await spend(7200, [food.id], 2000);
    const backup = await exportBackup();

    const other = createNodeDatabase();
    await migrateDatabase(other);
    await insertExpense(other, { amount: 300, categoryIds: [shopping.id], description: '', dateMillis: 3000 });
    for (let i = 0; i < 2; i++) {
      await combineBackup(other, planCombine(await readLocalData(other), backup));
    }

    const expenses = await listExpensesBetween(other, 0, 10_000);
    expect(expenses.map(({ amount }) => amount)).toEqual([300, 7200]);
    expect(await listCategories(other)).toHaveLength(INITIAL_CATEGORIES.length);
    other.close();
  });

  it('combinar une las categorías con el mismo nombre', async () => {
    const backup: Backup = {
      ...createBackup([{ id: 'otra-comida', name: 'comida' }], [], now),
      expenses: [{ id: 'g1', amount: 900, categoryIds: ['otra-comida'], description: '', dateMillis: 1 }],
    };
    await combineBackup(db, planCombine(await readLocalData(db), backup));

    const [expense] = await listExpensesBetween(db, 0, 10);
    expect(expense.categories).toEqual([{ id: food.id, name: food.name }]);
    expect(await listCategories(db)).toHaveLength(INITIAL_CATEGORIES.length);
  });

  it('si algo falla al reemplazar, los datos quedan como estaban', async () => {
    await spend(7200, [food.id], 2000);
    const before = await readBackupData(db);
    const broken: Backup = {
      ...createBackup([food], [], now),
      expenses: [{ id: 'g1', amount: 900, categoryIds: ['no-existe'], description: '', dateMillis: 1 }],
    };

    await expect(replaceWithBackup(db, broken)).rejects.toThrow();
    expect(await readBackupData(db)).toEqual(before);
  });
});
