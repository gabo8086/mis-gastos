import { formatShortDay } from './shortDay';

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime();
const now = at(2026, 12, 1);

describe('formatShortDay', () => {
  it('usa Hoy y Ayer', () => {
    expect(formatShortDay(now, now)).toBe('Hoy');
    expect(formatShortDay(at(2026, 11, 30), now)).toBe('Ayer');
  });

  it('abrevia otras fechas y agrega el año si no es el actual', () => {
    expect(formatShortDay(at(2026, 11, 23), now)).toBe('23 nov');
    expect(formatShortDay(at(2025, 12, 31), now)).toBe('31 dic 2025');
  });
});
