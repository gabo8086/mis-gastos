import { formatColones } from './formatColones';

describe('formatColones', () => {
  it('no agrega separador a montos menores a mil', () => {
    expect(formatColones(871)).toBe('₡871');
  });

  it('agrupa con espacio los montos de cuatro y cinco cifras', () => {
    expect(formatColones(7200)).toBe('₡7 200');
    expect(formatColones(12200)).toBe('₡12 200');
  });

  it('agrupa cada tres dígitos en montos grandes', () => {
    expect(formatColones(100000)).toBe('₡100 000');
    expect(formatColones(1250000)).toBe('₡1 250 000');
  });

  it('muestra el cero sin signo', () => {
    expect(formatColones(0)).toBe('₡0');
    expect(formatColones(-0)).toBe('₡0');
  });

  it('conserva el signo en montos negativos', () => {
    expect(formatColones(-500)).toBe('-₡500');
    expect(formatColones(-12200)).toBe('-₡12 200');
  });

  it('formatea el entero seguro más grande sin perder dígitos', () => {
    expect(formatColones(Number.MAX_SAFE_INTEGER)).toBe('₡9 007 199 254 740 991');
  });

  it.each([12.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'rechaza %p porque no es un entero seguro',
    (amount) => {
      expect(() => formatColones(amount)).toThrow(RangeError);
    },
  );
});
