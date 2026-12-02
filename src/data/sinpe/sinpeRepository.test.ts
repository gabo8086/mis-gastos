import { startOfDay, addDays } from '../../domain/dates/dates';
import type { SinpeDetection } from '../../domain/sinpe/bcrSms';
import { createNodeDatabase } from '../../testing/nodeDatabase';
import { INITIAL_CATEGORIES, migrateDatabase } from '../db/migrations';
import { deleteExpense, getExpense, insertExpense } from '../expenses/expenseRepository';
import {
  addSinpeExpense, countPendingSinpe, getSinpe, listPendingSinpe, saveDetections, setSinpeStatus,
  suggestSinpeCategories,
} from './sinpeRepository';

const [food, , sinpe, transport] = INITIAL_CATEGORIES;
const day = new Date(2026, 11, 2, 15, 30).getTime();
const dayRange = (millis: number) => ({ start: startOfDay(millis), end: addDays(millis, 1) });

function detection(receipt: string, changes: Partial<SinpeDetection> = {}): SinpeDetection {
  return {
    receipt, amount: 2000, recipient: 'PEREZ MORA ANA', phone: '88887777', reason: 'uber',
    dateMillis: day, ...changes,
  };
}

describe('sinpeRepository', () => {
  let db: ReturnType<typeof createNodeDatabase>;
  beforeEach(async () => {
    db = createNodeDatabase();
    await migrateDatabase(db);
  });
  afterEach(() => db.close());

  const accept = (receipt: string, categoryIds: string[]) =>
    addSinpeExpense(db, receipt, { amount: 2000, categoryIds, description: 'uber', dateMillis: day });

  it('guarda los nuevos y no repite un comprobante', async () => {
    expect(await saveDetections(db, [detection('r1'), detection('r2')])).toBe(2);
    expect(await saveDetections(db, [detection('r2'), detection('r3')])).toBe(1);
    expect(await countPendingSinpe(db)).toBe(3);
  });

  it('un SINPE descartado o agregado no vuelve a quedar pendiente al detectarlo otra vez', async () => {
    await saveDetections(db, [detection('r1'), detection('r2')]);
    await setSinpeStatus(db, 'r1', 'dismissed');
    await accept('r2', [sinpe.id]);
    expect(await saveDetections(db, [detection('r1'), detection('r2')])).toBe(0);
    expect(await countPendingSinpe(db)).toBe(0);
  });

  it('lista los pendientes del más reciente al más antiguo', async () => {
    await saveDetections(db, [detection('viejo', { dateMillis: day - 1000 }), detection('nuevo')]);
    expect((await listPendingSinpe(db, dayRange)).map(({ receipt }) => receipt)).toEqual(['nuevo', 'viejo']);
  });

  it('avisa si ya hay un gasto por el mismo monto ese día', async () => {
    await saveDetections(db, [detection('r1'), detection('r2', { amount: 3000 })]);
    await insertExpense(db, { amount: 2000, categoryIds: [food.id], description: '', dateMillis: day + 1000 });
    const pending = await listPendingSinpe(db, dayRange);
    expect(pending.map(({ receipt, possibleDuplicate }) => [receipt, possibleDuplicate]))
      .toEqual([['r2', false], ['r1', true]]);
  });

  it('el gasto de otro SINPE no cuenta como posible duplicado', async () => {
    await saveDetections(db, [detection('r1'), detection('r2')]);
    await accept('r1', [sinpe.id]);
    expect((await listPendingSinpe(db, dayRange))[0].possibleDuplicate).toBe(false);
  });

  it('agregar guarda el gasto y lo enlaza, una sola vez', async () => {
    await saveDetections(db, [detection('r1')]);
    const id = await accept('r1', [transport.id]);
    expect((await getExpense(db, id))?.categories).toEqual([{ id: transport.id, name: transport.name }]);
    expect(await countPendingSinpe(db)).toBe(0);
    await expect(accept('r1', [transport.id])).rejects.toThrow('ya no está pendiente');
  });

  it('si el gasto no se puede guardar, el SINPE sigue pendiente', async () => {
    await saveDetections(db, [detection('r1')]);
    await expect(accept('r1', ['no-existe'])).rejects.toThrow();
    expect(await countPendingSinpe(db)).toBe(1);
  });

  it('deshacer un descarte lo deja pendiente otra vez', async () => {
    await saveDetections(db, [detection('r1')]);
    await setSinpeStatus(db, 'r1', 'dismissed');
    await setSinpeStatus(db, 'r1', 'pending');
    expect(await countPendingSinpe(db)).toBe(1);
  });

  it('sugiere las categorías del último SINPE al mismo número', async () => {
    await saveDetections(db, [detection('r1'), detection('r2'), detection('r3', { phone: '60001111' })]);
    await accept('r1', [transport.id, food.id]);
    expect(await suggestSinpeCategories(db, await getSinpe(db, 'r2') as SinpeDetection))
      .toEqual([{ id: transport.id, name: transport.name }, { id: food.id, name: food.name }]);
    expect(await suggestSinpeCategories(db, await getSinpe(db, 'r3') as SinpeDetection)).toEqual([]);
  });

  it('sin número, sugiere por el nombre de quien recibe', async () => {
    await saveDetections(db, [
      detection('r1', { phone: null }), detection('r2', { phone: null }),
      detection('r3', { phone: null, recipient: 'OTRA PERSONA' }),
    ]);
    await accept('r1', [transport.id]);
    expect(await suggestSinpeCategories(db, { phone: null, recipient: 'PEREZ MORA ANA' }))
      .toEqual([{ id: transport.id, name: transport.name }]);
    expect(await suggestSinpeCategories(db, { phone: null, recipient: 'OTRA PERSONA' })).toEqual([]);
  });

  it('si se borra el gasto, ya no se usa para sugerir', async () => {
    await saveDetections(db, [detection('r1')]);
    await deleteExpense(db, await accept('r1', [transport.id]));
    expect(await suggestSinpeCategories(db, detection('r2'))).toEqual([]);
  });
});
