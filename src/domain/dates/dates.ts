const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export interface Month {
  year: number;
  /** 0 = enero. */
  month: number;
}

export function startOfDay(millis: number): number {
  const date = new Date(millis);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function addDays(millis: number, days: number): number {
  const date = new Date(millis);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime();
}

export function monthOf(millis: number): Month {
  const date = new Date(millis);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function shiftMonth({ year, month }: Month, delta: number): Month {
  const date = new Date(year, month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function isSameMonth(a: Month, b: Month): boolean {
  return a.year === b.year && a.month === b.month;
}

/** Rango del mes en hora local: incluye `start` y excluye `end`. */
export function monthRange({ year, month }: Month): { start: number; end: number } {
  return {
    start: new Date(year, month, 1).getTime(),
    end: new Date(year, month + 1, 1).getTime(),
  };
}

export function daysInMonth({ year, month }: Month): number {
  return new Date(year, month + 1, 0).getDate();
}

export function formatMonth({ year, month }: Month): string {
  return `${MONTHS[month]} ${year}`;
}

/** "Hoy", "Ayer" o "lunes 30 de noviembre" (con año si no es el actual). */
export function formatDay(millis: number, now: number): string {
  const day = startOfDay(millis);
  if (day === startOfDay(now)) return 'Hoy';
  if (day === addDays(now, -1)) return 'Ayer';
  const date = new Date(day);
  const label = `${WEEKDAYS[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]}`;
  const year = date.getFullYear();
  return year === new Date(now).getFullYear() ? label : `${label} de ${year}`;
}

/**
 * Momento que se guarda para un gasto del día elegido. Si es hoy, la hora
 * actual; si es otro día, el mediodía, para que no cambie de fecha al ajustar
 * la zona horaria.
 */
export function resolveExpenseMillis(day: number, now: number): number {
  if (startOfDay(day) === startOfDay(now)) return now;
  const date = new Date(day);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTime();
}
