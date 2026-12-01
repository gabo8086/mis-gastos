import {
  addDays, daysInMonth, formatDay, formatMonth, monthOf, monthRange,
  resolveExpenseMillis, shiftMonth, startOfDay,
} from './dates';

const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const now = at(2026, 12, 1, 10, 30);

describe('formatDay', () => {
  it('usa Hoy y Ayer aunque cambie el mes', () => {
    expect(formatDay(at(2026, 12, 1, 23, 59), now)).toBe('Hoy');
    expect(formatDay(at(2026, 11, 30, 0, 0), now)).toBe('Ayer');
  });

  it('escribe la fecha completa para otros días', () => {
    expect(formatDay(at(2026, 11, 23, 12), now)).toBe('lunes 23 de noviembre');
  });

  it('agrega el año cuando no es el actual', () => {
    expect(formatDay(at(2025, 12, 31), now)).toBe('miércoles 31 de diciembre de 2025');
  });
});

describe('meses', () => {
  it('cubre el mes completo sin incluir el siguiente', () => {
    expect(monthRange({ year: 2026, month: 11 })).toEqual({
      start: at(2026, 12, 1),
      end: at(2027, 1, 1),
    });
  });

  it('cambia de año al avanzar o retroceder', () => {
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
  });

  it('conoce los años bisiestos', () => {
    expect(daysInMonth({ year: 2028, month: 1 })).toBe(29);
    expect(daysInMonth({ year: 2026, month: 1 })).toBe(28);
  });

  it('formatea y obtiene el mes', () => {
    expect(formatMonth(monthOf(now))).toBe('diciembre 2026');
  });
});

describe('días', () => {
  it('retrocede entre meses', () => {
    expect(addDays(now, -1)).toBe(at(2026, 11, 30));
    expect(startOfDay(now)).toBe(at(2026, 12, 1));
  });
});

describe('resolveExpenseMillis', () => {
  it('usa la hora actual si el día elegido es hoy', () => {
    expect(resolveExpenseMillis(startOfDay(now), now)).toBe(now);
  });

  it('usa el mediodía si es otro día', () => {
    expect(resolveExpenseMillis(at(2026, 11, 23), now)).toBe(at(2026, 11, 23, 12));
  });

  it('respeta el día elegido si la medianoche pasa antes de guardar', () => {
    const chosen = at(2026, 11, 30);
    expect(resolveExpenseMillis(chosen, at(2026, 12, 1, 0, 2))).toBe(at(2026, 11, 30, 12));
  });
});
