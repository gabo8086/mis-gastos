import type { Expense } from './expense';
import { hasChanges, toEditedExpense, toExpenseForm, toNewExpenseValues } from './expenseEdit';

const at = (d: number, h = 0, min = 0) => new Date(2026, 11, d, h, min).getTime();
const now = at(5, 10);
const expense: Expense = {
  id: 'e1', amount: 7200, description: 'café', dateMillis: at(3, 15, 42),
  categories: [{ id: 'ocio', name: 'Ocio' }, { id: 'comida', name: 'Comida' }],
};
const form = toExpenseForm(expense);

describe('edición de gastos', () => {
  it('carga el formulario con los valores guardados', () => {
    expect(form).toEqual({
      amount: 7200, categoryIds: ['ocio', 'comida'], day: at(3), description: 'café',
    });
  });

  it('no detecta cambios si no se tocó nada', () => {
    expect(hasChanges(form, expense)).toBe(false);
    expect(hasChanges({ ...form, description: ' café ' }, expense)).toBe(false);
    expect(hasChanges({ ...form, categoryIds: ['comida', 'ocio'] }, expense)).toBe(false);
  });

  it.each([
    { amount: 7201 }, { day: at(4) }, { description: 'té' }, { categoryIds: ['ocio'] },
  ])('detecta el cambio %p', (change) => {
    expect(hasChanges({ ...form, ...change }, expense)).toBe(true);
  });

  it('conserva la hora original si el día no cambió', () => {
    expect(toEditedExpense({ ...form, amount: 500 }, expense, now)).toEqual({
      ...toNewExpenseValues(expense), amount: 500,
    });
  });

  it('usa el nuevo día si cambió', () => {
    expect(toEditedExpense({ ...form, day: at(4) }, expense, now)?.dateMillis).toBe(at(4, 12));
    expect(toEditedExpense({ ...form, day: at(5) }, expense, now)?.dateMillis).toBe(now);
  });

  it('rechaza un formulario inválido', () => {
    expect(toEditedExpense({ ...form, categoryIds: [] }, expense, now)).toBeNull();
  });
});
