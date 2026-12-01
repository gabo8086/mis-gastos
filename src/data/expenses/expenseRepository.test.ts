import { createNodeDatabase } from '../../testing/nodeDatabase';
import { INITIAL_CATEGORIES, migrateDatabase } from '../db/migrations';
import {
  deleteExpense, getExpense, insertExpense, listExpensesBetween, updateExpense,
} from './expenseRepository';

const [food, shopping] = INITIAL_CATEGORIES.map(({ id, name }) => ({ id, name }));
const expense = (dateMillis: number, amount = 7200, categoryIds: string[] = [food.id]) => ({
  amount, categoryIds, description: 'café', dateMillis,
});

describe('expenseRepository', () => {
  let db: ReturnType<typeof createNodeDatabase>;
  beforeEach(async () => {
    db = createNodeDatabase();
    await migrateDatabase(db);
  });
  afterEach(() => db.close());

  const count = async (table: string) =>
    (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`, []))?.n;

  it('guarda un gasto y lo devuelve con su categoría', async () => {
    const id = await insertExpense(db, expense(1000));
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(await listExpensesBetween(db, 0, 2000)).toEqual([
      { id, amount: 7200, description: 'café', dateMillis: 1000, categories: [food] },
    ]);
  });

  it('guarda varias categorías en el orden elegido, sin duplicar el gasto', async () => {
    await insertExpense(db, expense(1000, 7200, [shopping.id, food.id]));
    const found = await listExpensesBetween(db, 0, 2000);
    expect(found).toHaveLength(1);
    expect(found[0].categories).toEqual([shopping, food]);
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

  it('elimina solo el gasto indicado y sus vínculos, no las categorías', async () => {
    const kept = await insertExpense(db, expense(1000));
    const removed = await insertExpense(db, expense(1001, 500, [shopping.id, food.id]));
    await deleteExpense(db, removed);
    const found = await listExpensesBetween(db, 0, 2000);
    expect(found.map(({ id }) => id)).toEqual([kept]);
    expect(await count('expense_categories')).toBe(1);
    expect(await count('categories')).toBe(INITIAL_CATEGORIES.length);
  });

  it('busca un gasto por id', async () => {
    const id = await insertExpense(db, expense(1000));
    await insertExpense(db, expense(2000));
    expect(await getExpense(db, id)).toMatchObject({ id, dateMillis: 1000, categories: [food] });
    expect(await getExpense(db, 'nada')).toBeNull();
  });

  it('actualiza valores y categorías sin tocar otros gastos', async () => {
    const other = await insertExpense(db, expense(1000));
    const id = await insertExpense(db, expense(1000, 500, [food.id, shopping.id]));
    await updateExpense(db, id, {
      amount: 900, categoryIds: [shopping.id], description: 'té', dateMillis: 3000,
    });
    expect(await getExpense(db, id)).toEqual({
      id, amount: 900, description: 'té', dateMillis: 3000, categories: [shopping],
    });
    expect(await getExpense(db, other)).toMatchObject({ amount: 7200, categories: [food] });
    expect(await count('expenses')).toBe(2);
    expect(await count('expense_categories')).toBe(2);
  });

  it('deja el gasto como estaba si la actualización falla', async () => {
    const id = await insertExpense(db, expense(1000));
    const before = await getExpense(db, id);
    await expect(updateExpense(db, id, expense(5, 0))).rejects.toThrow();
    await expect(updateExpense(db, id, expense(5, 100, ['nada']))).rejects.toThrow();
    await expect(updateExpense(db, id, expense(5, 100, []))).rejects.toThrow('categoría');
    expect(await getExpense(db, id)).toEqual(before);
  });

  it('no crea un gasto al actualizar uno que no existe', async () => {
    await expect(updateExpense(db, 'nada', expense(1))).rejects.toThrow();
    expect(await count('expenses')).toBe(0);
  });

  it.each([0, -500, 12.5])('la base rechaza el monto %p', async (amount) => {
    await expect(insertExpense(db, expense(1000, amount))).rejects.toThrow();
  });

  it('no deja un gasto a medias si una categoría no existe', async () => {
    await expect(insertExpense(db, expense(1, 100, [food.id, 'nada']))).rejects.toThrow();
    expect(await count('expenses')).toBe(0);
    expect(await count('expense_categories')).toBe(0);
  });

  it('rechaza un gasto sin categorías', async () => {
    await expect(insertExpense(db, expense(1, 100, []))).rejects.toThrow('categoría');
  });

  it('la base impide borrar una categoría con gastos', async () => {
    await insertExpense(db, expense(1000));
    await expect(db.runAsync('DELETE FROM categories WHERE id = ?', [food.id])).rejects.toThrow();
    await db.runAsync('DELETE FROM categories WHERE id = ?', [shopping.id]);
  });
});
