export const MAX_AMOUNT = 999_999_999;

export type AmountKey =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | '000'
  | 'backspace';

export interface AmountInputResult {
  amount: number;
  /** true si la tecla se ignoró porque el monto pasaría del máximo. */
  limitReached: boolean;
}

/** Aplica una tecla del teclado numérico al monto en colones enteros. */
export function applyAmountKey(amount: number, key: AmountKey): AmountInputResult {
  if (key === 'backspace') {
    return { amount: Math.trunc(amount / 10), limitReached: false };
  }
  const next = Number(`${amount}${key}`);
  if (next > MAX_AMOUNT) {
    return { amount, limitReached: true };
  }
  return { amount: next, limitReached: false };
}
