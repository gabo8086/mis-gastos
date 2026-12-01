import { hasUnsavedInput, toNewExpense, validateExpenseForm, type ExpenseForm } from './expenseForm';

const now = new Date(2026, 11, 1, 10, 30).getTime();
const today = new Date(2026, 11, 1).getTime();
const form = (changes: Partial<ExpenseForm> = {}): ExpenseForm => ({
  amount: 7200, categoryId: 'sinpe', day: today, description: '', ...changes,
});

describe('validateExpenseForm', () => {
  it('no reporta errores si hay monto y categoría', () => {
    expect(validateExpenseForm(form())).toEqual({});
  });

  it('indica todo lo que falta a la vez', () => {
    expect(validateExpenseForm(form({ amount: 0, categoryId: null }))).toEqual({
      amount: 'Escribe cuánto gastaste',
      category: 'Elige una categoría',
    });
  });
});

describe('hasUnsavedInput', () => {
  it('ignora la categoría y los espacios', () => {
    expect(hasUnsavedInput(form({ amount: 0, description: '   ' }))).toBe(false);
  });

  it('detecta monto o nota', () => {
    expect(hasUnsavedInput(form())).toBe(true);
    expect(hasUnsavedInput(form({ amount: 0, description: 'café' }))).toBe(true);
  });
});

describe('toNewExpense', () => {
  it('recorta la nota y usa la hora actual para hoy', () => {
    expect(toNewExpense(form({ description: '  café  ' }), now)).toEqual({
      amount: 7200, categoryId: 'sinpe', description: 'café', dateMillis: now,
    });
  });

  it.each([{ amount: 0 }, { amount: 12.5 }, { categoryId: null }])('rechaza %p', (changes) => {
    expect(toNewExpense(form(changes), now)).toBeNull();
  });
});
