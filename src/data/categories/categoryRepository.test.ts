import { createNodeDatabase } from '../../testing/nodeDatabase';
import { INITIAL_CATEGORIES, migrateDatabase } from '../db/migrations';
import { deleteExpense, getExpense, insertExpense } from '../expenses/expenseRepository';
import {
  deleteCategory, insertCategory, listCategories, listCategoryUsage, renameCategory,
} from './categoryRepository';

const [food, shopping, sinpe, transport] = INITIAL_CATEGORIES;

describe('categoryRepository', () => {
  let db: ReturnType<typeof createNodeDatabase>;
  beforeEach(async () => {
    db = createNodeDatabase();
    await migrateDatabase(db);
  });
  afterEach(() => db.close());

  const spend = (...categoryIds: string[]) =>
    insertExpense(db, { amount: 100, categoryIds, description: '', dateMillis: 1000 });
  const names = async () => (await listCategories(db)).map(({ name }) => name);

  it('ordena por frecuencia de uso y desempata por orden de creación', async () => {
    await spend(transport.id);
    await spend(transport.id, sinpe.id);
    await spend(shopping.id);
    expect((await names()).slice(0, 4)).toEqual([
      transport.name, shopping.name, sinpe.name, food.name,
    ]);
  });

  it('deja de contar los gastos eliminados', async () => {
    const id = await spend(transport.id);
    expect((await names())[0]).toBe(transport.name);
    await deleteExpense(db, id);
    expect((await names())[0]).toBe(food.name);
  });

  it('agrega categorías propias al final y las sube cuando se usan', async () => {
    const id = await insertCategory(db, 'Mascotas');
    expect((await names()).at(-1)).toBe('Mascotas');
    await spend(id);
    expect((await names())[0]).toBe('Mascotas');
  });

  it('informa cuántos gastos usa cada categoría', async () => {
    await spend(food.id, shopping.id);
    await spend(food.id);
    const usage = await listCategoryUsage(db);
    expect(usage[0]).toEqual({ id: food.id, name: food.name, expenseCount: 2 });
    expect(usage[1]).toEqual({ id: shopping.id, name: shopping.name, expenseCount: 1 });
    expect(usage.at(-1)?.expenseCount).toBe(0);
  });

  it('renombra y los gastos muestran el nombre nuevo', async () => {
    const id = await spend(food.id);
    await renameCategory(db, food.id, 'Alimentación');
    expect((await getExpense(db, id))?.categories).toEqual([{ id: food.id, name: 'Alimentación' }]);
  });

  it('elimina una categoría sin gastos', async () => {
    await deleteCategory(db, sinpe.id, null);
    expect(await names()).not.toContain(sinpe.name);
  });

  it('no elimina una categoría con gastos si no se indica a dónde pasarlos', async () => {
    const id = await spend(food.id);
    await expect(deleteCategory(db, food.id, null)).rejects.toThrow();
    expect((await getExpense(db, id))?.categories).toHaveLength(1);
    expect(await names()).toContain(food.name);
  });

  it('pasa los gastos a otra categoría sin perder ni duplicar', async () => {
    const only = await spend(food.id);
    const both = await spend(food.id, shopping.id);
    const mixed = await spend(transport.id, food.id);
    await deleteCategory(db, food.id, shopping.id);

    const categoriesOf = async (id: string) =>
      (await getExpense(db, id))?.categories.map(({ name }) => name).sort();
    expect(await categoriesOf(only)).toEqual([shopping.name]);
    expect(await categoriesOf(both)).toEqual([shopping.name]);
    expect(await categoriesOf(mixed)).toEqual([shopping.name, transport.name].sort());
    expect(await names()).not.toContain(food.name);
    expect(await db.getAllAsync('PRAGMA foreign_key_check', [])).toEqual([]);
  });

  it('no cambia nada si el destino no existe o es la misma categoría', async () => {
    const id = await spend(food.id);
    await expect(deleteCategory(db, food.id, 'nada')).rejects.toThrow();
    await expect(deleteCategory(db, food.id, food.id)).rejects.toThrow('sí misma');
    expect((await getExpense(db, id))?.categories).toEqual([{ id: food.id, name: food.name }]);
  });
});
