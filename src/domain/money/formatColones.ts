/**
 * Formatea un monto en colones enteros para mostrarlo en la UI.
 * Ejemplo: 12200 -> "₡12 200".
 */
export function formatColones(amount: number): string {
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError(`El monto debe ser un entero en colones: ${amount}`);
  }
  const sign = amount < 0 ? '-' : '';
  const grouped = Math.abs(amount)
    .toString()
    .replace(/\B(?=(\d{3})+$)/g, ' ');
  return `${sign}₡${grouped}`;
}
