import type { Category } from '../categories/category';
import { formatShare, summarizeByCategory } from './categorySummary';
import type { Expense } from './expense';

const food: Category = { id: 'comida', name: 'Comida' };
const fun: Category = { id: 'ocio', name: 'Ocio' };
const bus: Category = { id: 'transporte', name: 'Transporte' };

let next = 0;
function expense(amount: number, ...categories: Category[]): Expense {
  next += 1;
  return { id: `g${next}`, amount, categories, description: '', dateMillis: next };
}

describe('summarizeByCategory', () => {
  it('suma por categoría y ordena de mayor a menor', () => {
    const summary = summarizeByCategory([
      expense(1000, bus), expense(5000, food), expense(2000, food), expense(500, bus),
    ]);
    expect(summary.monthTotal).toBe(8500);
    expect(summary.categories.map(({ category, total, count }) => [category.name, total, count]))
      .toEqual([['Comida', 7000, 2], ['Transporte', 1500, 2]]);
    expect(summary.overlaps).toBe(false);
  });

  it('cuenta completo un gasto con varias categorías en cada una, y una vez en el total', () => {
    const summary = summarizeByCategory([expense(7200, fun, food), expense(800, food)]);
    expect(summary.monthTotal).toBe(8000);
    expect(summary.categories.map(({ category, total }) => [category.name, total]))
      .toEqual([['Comida', 8000], ['Ocio', 7200]]);
    expect(summary.categories.reduce((sum, { total }) => sum + total, 0)).toBeGreaterThan(8000);
    expect(summary.overlaps).toBe(true);
  });

  it('calcula la parte del total del mes', () => {
    const { categories } = summarizeByCategory([expense(7500, food, fun), expense(2500, bus)]);
    expect(categories.map(({ share }) => share)).toEqual([0.75, 0.75, 0.25]);
  });

  it('desempata por nombre', () => {
    const { categories } = summarizeByCategory([expense(100, fun), expense(100, food)]);
    expect(categories.map(({ category }) => category.name)).toEqual(['Comida', 'Ocio']);
  });

  it('sin gastos no hay categorías', () => {
    expect(summarizeByCategory([])).toEqual({ monthTotal: 0, categories: [], overlaps: false });
  });
});

describe('formatShare', () => {
  it('redondea a porcentaje entero', () => {
    expect(formatShare(0.456)).toBe('46 %');
    expect(formatShare(1)).toBe('100 %');
    expect(formatShare(0)).toBe('0 %');
  });

  it('no muestra 0 % si hay algo de gasto', () => {
    expect(formatShare(0.004)).toBe('menos de 1 %');
  });
});
