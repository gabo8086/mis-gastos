import { startOfDay } from '../dates/dates';
import type { SinpeDetection } from './bcrSms';
import { toSinpeExpense, toSinpeForm } from './sinpeExpense';

const sent = new Date(2026, 11, 1, 18, 25).getTime();
const now = new Date(2026, 11, 2, 9, 0).getTime();
const detection: SinpeDetection = {
  receipt: '100001', amount: 2000, recipient: 'PEREZ MORA ANA', phone: '88887777',
  reason: 'uber', dateMillis: sent,
};

describe('SINPE como gasto', () => {
  it('llena el formulario con monto, día, motivo y categorías', () => {
    expect(toSinpeForm(detection, ['transporte'])).toEqual({
      amount: 2000, categoryIds: ['transporte'], day: startOfDay(sent), description: 'uber',
    });
  });

  it('conserva la hora exacta del SINPE', () => {
    const expense = toSinpeExpense(toSinpeForm(detection, ['transporte']), detection, now);
    expect(expense).toEqual({
      amount: 2000, categoryIds: ['transporte'], description: 'uber', dateMillis: sent,
    });
  });

  it('si se cambia el día, usa el mediodía del día elegido', () => {
    const form = { ...toSinpeForm(detection, ['transporte']), day: startOfDay(sent) - 86_400_000 };
    expect(toSinpeExpense(form, detection, now)?.dateMillis)
      .toBe(new Date(2026, 10, 30, 12).getTime());
  });

  it('sin categoría no se puede guardar', () => {
    expect(toSinpeExpense(toSinpeForm(detection, []), detection, now)).toBeNull();
  });
});
