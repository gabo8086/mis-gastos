import { groupByDay, summarizeMonth, sumAmounts } from './summary';

const at = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h).getTime();

describe('sumAmounts', () => {
  it('suma colones enteros', () => {
    expect(sumAmounts([{ amount: 7200 }, { amount: 5000 }])).toBe(12200);
    expect(sumAmounts([])).toBe(0);
  });
});

describe('groupByDay', () => {
  it('agrupa por día y ordena del más reciente al más antiguo', () => {
    const a = { amount: 100, dateMillis: at(2026, 12, 1, 8) };
    const b = { amount: 200, dateMillis: at(2026, 11, 30, 23) };
    const c = { amount: 300, dateMillis: at(2026, 12, 1, 20) };
    expect(groupByDay([b, c, a])).toEqual([
      { day: at(2026, 12, 1), total: 400, expenses: [c, a] },
      { day: at(2026, 11, 30), total: 200, expenses: [b] },
    ]);
  });
});

describe('summarizeMonth', () => {
  const expenses = [{ amount: 7200 }, { amount: 5000 }];

  it('promedia el mes en curso entre los días transcurridos', () => {
    expect(summarizeMonth(expenses, { year: 2026, month: 9 }, at(2026, 10, 14, 9))).toEqual({
      total: 12200, count: 2, dailyAverage: 871,
    });
  });

  it('promedia un mes pasado entre todos sus días', () => {
    const { dailyAverage } = summarizeMonth(expenses, { year: 2026, month: 9 }, at(2026, 12, 1));
    expect(dailyAverage).toBe(394);
  });

  it('da cero sin gastos', () => {
    expect(summarizeMonth([], { year: 2026, month: 11 }, at(2026, 12, 1))).toEqual({
      total: 0, count: 0, dailyAverage: 0,
    });
  });
});
