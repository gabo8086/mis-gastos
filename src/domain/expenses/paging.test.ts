import { countExpenses, takeDays } from './paging';

const group = (day: number, size: number) => ({ day, total: size, expenses: Array(size).fill('x') });
const groups = [group(3, 2), group(2, 3), group(1, 1)];

describe('takeDays', () => {
  it('incluye días completos hasta llegar al mínimo', () => {
    expect(takeDays(groups, 1)).toEqual([groups[0]]);
    expect(takeDays(groups, 2)).toEqual([groups[0]]);
    expect(takeDays(groups, 3)).toEqual([groups[0], groups[1]]);
  });

  it('devuelve todo si no alcanza el mínimo', () => {
    expect(takeDays(groups, 100)).toEqual(groups);
    expect(takeDays([], 10)).toEqual([]);
  });
});

describe('countExpenses', () => {
  it('cuenta los gastos de todos los días', () => {
    expect(countExpenses(groups)).toBe(6);
  });
});
