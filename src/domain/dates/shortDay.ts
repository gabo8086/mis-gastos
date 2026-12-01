import { addDays, startOfDay } from './dates';

const SHORT_MONTHS = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

/** "Hoy", "Ayer" o "23 nov" (con año si no es el actual). */
export function formatShortDay(millis: number, now: number): string {
  const day = startOfDay(millis);
  if (day === startOfDay(now)) return 'Hoy';
  if (day === addDays(now, -1)) return 'Ayer';
  const date = new Date(day);
  const label = `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
  const year = date.getFullYear();
  return year === new Date(now).getFullYear() ? label : `${label} ${year}`;
}
