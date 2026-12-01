import { applyAmountKey, MAX_AMOUNT, type AmountKey } from './amountInput';

function type(...keys: AmountKey[]): number {
  return keys.reduce((amount, key) => applyAmountKey(amount, key).amount, 0);
}

describe('applyAmountKey', () => {
  it('agrega dígitos a la derecha', () => {
    expect(type('7', '2', '0', '0')).toBe(7200);
  });

  it('agrega miles con una sola tecla', () => {
    expect(type('1', '2', '000')).toBe(12000);
  });

  it('ignora los ceros a la izquierda', () => {
    expect(type('0', '000', '5')).toBe(5);
  });

  it('borra el último dígito y se detiene en cero', () => {
    expect(type('7', '2', 'backspace')).toBe(7);
    expect(type('7', 'backspace', 'backspace')).toBe(0);
  });

  it('conserva el monto y avisa cuando se pasaría del máximo', () => {
    expect(applyAmountKey(MAX_AMOUNT, '1')).toEqual({ amount: MAX_AMOUNT, limitReached: true });
    expect(applyAmountKey(1_000_000, '000')).toEqual({ amount: 1_000_000, limitReached: true });
  });

  it('permite llegar exactamente al máximo', () => {
    expect(applyAmountKey(99_999_999, '9')).toEqual({ amount: MAX_AMOUNT, limitReached: false });
  });
});
