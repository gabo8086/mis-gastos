import { createNodeDatabase } from '../../testing/nodeDatabase';
import { INITIAL_CATEGORIES, migrateDatabase } from '../db/migrations';
import { deleteExpense, insertExpense } from '../expenses/expenseRepository';
import { insertCategory, listCategories } from './categoryRepository';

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
});
