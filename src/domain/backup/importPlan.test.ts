import { categoriesLabel } from '../text/counts';
import { createBackup, type BackupExpense } from './backup';
import {
  describeAdditions, describeExpenses, planCombine, summarizeBackup,
} from './importPlan';

const food = { id: 'cat-comida', name: 'Comida' };
const fun = { id: 'cat-ocio', name: 'Ocio' };
const now = new Date(2026, 11, 1, 10).getTime();

function expense(id: string, dateMillis: number, categoryIds = [food.id]): BackupExpense {
  return { id, amount: 1000, categoryIds, description: '', dateMillis };
}

describe('describeExpenses', () => {
  const describeFor = (...dates: number[]) =>
    describeExpenses(
      summarizeBackup(createBackup([food], dates.map((date, i) => expense(`g${i}`, date)), now)),
      now,
    );

  it('dice cuántos gastos hay y entre qué fechas', () => {
    expect(describeFor(new Date(2026, 9, 14).getTime(), new Date(2026, 0, 1).getTime()))
      .toBe('2 gastos del 01/01 al 14/10');
  });

  it('agrega el año si algún gasto no es de este año', () => {
    expect(describeFor(new Date(2025, 11, 31).getTime(), new Date(2026, 0, 2).getTime()))
      .toBe('2 gastos del 31/12/2025 al 02/01/2026');
  });

  it('usa una sola fecha si todos son del mismo día', () => {
    const day = new Date(2026, 4, 3, 9).getTime();
    expect(describeFor(day)).toBe('1 gasto del 03/05');
    expect(describeFor(day, day + 1000)).toBe('2 gastos del 03/05');
  });

  it('avisa cuando no hay gastos', () => {
    expect(describeFor()).toBe('Sin gastos');
  });

  it('separa los miles con espacio', () => {
    expect(categoriesLabel(1)).toBe('1 categoría');
    const many = Array.from({ length: 1240 }, (_, i) => expense(`g${i}`, now));
    expect(describeExpenses(summarizeBackup(createBackup([food], many, now)), now))
      .toBe('1 240 gastos del 01/12');
  });
});

describe('planCombine', () => {
  it('agrega solo los gastos y categorías que faltan', () => {
    const backup = createBackup([food, fun], [expense('a', 1), expense('b', 2, [fun.id])], now);
    const plan = planCombine({ categories: [food], expenseIds: new Set(['a']) }, backup);
    expect(plan.categoriesToAdd).toEqual([fun]);
    expect(plan.expensesToAdd).toEqual([expense('b', 2, [fun.id])]);
    expect(plan.skippedExpenses).toBe(1);
  });

  it('no cambia el nombre de una categoría que ya existe', () => {
    const backup = createBackup([{ id: food.id, name: 'Alimentación' }], [], now);
    expect(planCombine({ categories: [food], expenseIds: new Set() }, backup).categoriesToAdd)
      .toEqual([]);
  });

  it('une una categoría con el mismo nombre aunque tenga otro id', () => {
    const otherFood = { id: 'cat-comida-2', name: 'comída ' };
    const backup = createBackup(
      [otherFood, fun],
      [expense('a', 1, [otherFood.id]), expense('b', 2, [otherFood.id, fun.id])],
      now,
    );
    const plan = planCombine({ categories: [food], expenseIds: new Set() }, backup);
    expect(plan.categoriesToAdd).toEqual([fun]);
    expect(plan.expensesToAdd.map(({ categoryIds }) => categoryIds)).toEqual([
      [food.id], [food.id, fun.id],
    ]);
  });

  it('no repite una categoría en un gasto si dos se unen en la misma', () => {
    const copy = { id: 'cat-comida-2', name: 'Comida' };
    const backup = createBackup([food, copy], [expense('a', 1, [food.id, copy.id])], now);
    const plan = planCombine({ categories: [food], expenseIds: new Set() }, backup);
    expect(plan.expensesToAdd[0].categoryIds).toEqual([food.id]);
  });

  it('con el dispositivo vacío lo agrega todo', () => {
    const backup = createBackup([food, fun], [expense('a', 1)], now);
    const plan = planCombine({ categories: [], expenseIds: new Set() }, backup);
    expect(plan).toEqual({
      categoriesToAdd: [food, fun], expensesToAdd: [expense('a', 1)], skippedExpenses: 0,
    });
  });
});

describe('describeAdditions', () => {
  const plan = (expenses: number, categories: number) => ({
    expensesToAdd: Array.from({ length: expenses }, (_, i) => expense(`g${i}`, 1)),
    categoriesToAdd: Array.from({ length: categories }, (_, i) => ({ id: `c${i}`, name: `C${i}` })),
    skippedExpenses: 0,
  });

  it('nombra solo lo que se agrega', () => {
    expect(describeAdditions(plan(30, 2))).toBe('30 gastos y 2 categorías');
    expect(describeAdditions(plan(1, 0))).toBe('1 gasto');
    expect(describeAdditions(plan(0, 1))).toBe('1 categoría');
    expect(describeAdditions(plan(0, 0))).toBe('');
  });
});
