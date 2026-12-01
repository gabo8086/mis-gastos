import { createNodeDatabase } from '../../testing/nodeDatabase';
import { DEFAULT_CATEGORIES } from '../categories/defaultCategories';
import { migrateDatabase } from '../db/migrations';
import { deleteExpense, insertExpense, listExpensesBetween } from './expenseRepository';

const [food, shopping] = DEFAULT_CATEGORIES;
const expense = (dateMillis: number, amount = 7200) => ({
  amount, categoryId: food.id, description: 'café', dateMillis,
});

describe('expenseRepository', () => {
  let db: ReturnType<typeof createNodeDatabase>;
  beforeEach(async () => {
    db = createNodeDatabase();
    await migrateDatabase(db);
  });
  afterEach(() => db.close());

  it('guarda un gasto y lo devuelve con su categoría', async () => {
    const id = await insertExpense(db, expense(1000));
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(await listExpensesBetween(db, 0, 2000)).toEqual([
      { id, ...expense(1000), category: food },
    ]);
  });

  it('genera ids distintos', async () => {
    const ids = new Set<string>();
    for (let i = 0; i < 200; i++) ids.add(await insertExpense(db, expense(i)));
    expect(ids.size).toBe(200);
  });

  it('incluye el inicio del rango y excluye el final', async () => {
    const atStart = await insertExpense(db, expense(1000));
    await insertExpense(db, expense(2000));
    await insertExpense(db, expense(999));
    const found = await listExpensesBetween(db, 1000, 2000);
    expect(found.map(({ id }) => id)).toEqual([atStart]);
  });

  it('ordena del más reciente al más antiguo, y el último agregado primero si empatan', async () => {
    const first = await insertExpense(db, expense(1000));
    const tied = await insertExpense(db, expense(1000));
    const latest = await insertExpense(db, expense(1500));
    const found = await listExpensesBetween(db, 0, 2000);
    expect(found.map(({ id }) => id)).toEqual([latest, tied, first]);
  });

  it('conserva montos grandes y fechas sin perder precisión', async () => {
    await insertExpense(db, expense(1_796_142_600_123, 999_999_999));
    const [saved] = await listExpensesBetween(db, 0, Number.MAX_SAFE_INTEGER);
    expect(saved.amount).toBe(999_999_999);
    expect(saved.dateMillis).toBe(1_796_142_600_123);
  });

  it('elimina solo el gasto indicado', async () => {
    const kept = await insertExpense(db, expense(1000));
    const removed = await insertExpense(db, { ...expense(1001), categoryId: shopping.id });
    await deleteExpense(db, removed);
    const found = await listExpensesBetween(db, 0, 2000);
    expect(found.map(({ id }) => id)).toEqual([kept]);
  });

  it.each([0, -500, 12.5])('la base rechaza el monto %p', async (amount) => {
    await expect(insertExpense(db, expense(1000, amount))).rejects.toThrow();
  });

  it('la base rechaza categorías inexistentes y borrar una categoría con gastos', async () => {
    await expect(insertExpense(db, { ...expense(1), categoryId: 'nada' })).rejects.toThrow();
    await insertExpense(db, expense(1000));
    await expect(db.runAsync('DELETE FROM categories WHERE id = ?', [food.id])).rejects.toThrow();
    await db.runAsync('DELETE FROM categories WHERE id = ?', [shopping.id]);
  });
});
