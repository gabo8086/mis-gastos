import type { Category } from '../categories/category';
import { MAX_CATEGORY_NAME_LENGTH } from '../categories/categoryName';
import { MAX_DESCRIPTION_LENGTH } from '../expenses/expenseForm';
import { MAX_AMOUNT } from '../money/amountInput';

/** Identificador del respaldo. Es independiente del nombre visible de la app. */
export const BACKUP_APP = 'expense-buddy';
/** Versión del formato JSON, independiente de la versión de la base de datos. */
export const BACKUP_VERSION = 1;

export interface BackupExpense {
  id: string;
  /** Colones enteros. */
  amount: number;
  /** Al menos una, sin repetir, y todas existen en `categories`. */
  categoryIds: string[];
  description: string;
  /** Epoch millis (UTC). */
  dateMillis: number;
}

export interface Backup {
  app: typeof BACKUP_APP;
  version: typeof BACKUP_VERSION;
  /** ISO 8601 en UTC, sin milisegundos. */
  exportedAt: string;
  /** Todas las categorías, también las que no tienen gastos. */
  categories: Category[];
  expenses: BackupExpense[];
}

export type BackupCheck = { ok: true; backup: Backup } | { ok: false; error: string };

export function createBackup(
  categories: readonly Category[],
  expenses: readonly BackupExpense[],
  now: number,
): Backup {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date(now).toISOString().replace(/\.\d{3}Z$/, 'Z'),
    categories: categories.map(({ id, name }) => ({ id, name })),
    expenses: expenses.map(({ id, amount, categoryIds, description, dateMillis }) => ({
      id, amount, categoryIds: [...categoryIds], description, dateMillis,
    })),
  };
}

export function serializeBackup(backup: Backup): string {
  return `${JSON.stringify(backup, null, 2)}\n`;
}

/** expense-buddy-respaldo-AAAA-MM-DD.json, con la fecha local. */
export function backupFileName(now: number): string {
  const date = new Date(now);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${BACKUP_APP}-respaldo-${date.getFullYear()}-${month}-${day}.json`;
}

const NOT_A_BACKUP = 'Este archivo no es un respaldo de Mis Gastos.';
const NEWER_VERSION =
  'El respaldo es de una versión más nueva de Mis Gastos. Actualiza la app e intenta de nuevo.';

class InvalidBackup extends Error {}

/** Lanza `InvalidBackup` con un detalle que el usuario pueda entender. */
function invalid(detail: string): never {
  throw new InvalidBackup(`El respaldo está dañado: ${detail}. Tus datos no cambiaron.`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readId(value: unknown, what: string): string {
  if (typeof value !== 'string' || value.trim() === '') invalid(`${what} no tiene identificador`);
  return value;
}

function readCategories(value: unknown): Category[] {
  if (!Array.isArray(value)) invalid('faltan las categorías');
  const seen = new Set<string>();
  return value.map((item: unknown, index) => {
    const what = `la categoría ${index + 1}`;
    if (!isRecord(item)) invalid(`${what} no es válida`);
    const id = readId(item.id, what);
    if (seen.has(id)) invalid(`${what} está repetida`);
    seen.add(id);
    const name = typeof item.name === 'string' ? item.name.trim().replace(/\s+/g, ' ') : '';
    if (name === '' || name.length > MAX_CATEGORY_NAME_LENGTH) {
      invalid(`${what} no tiene un nombre válido`);
    }
    return { id, name };
  });
}

function readExpenses(value: unknown, categoryIds: ReadonlySet<string>): BackupExpense[] {
  if (!Array.isArray(value)) invalid('faltan los gastos');
  const seen = new Set<string>();
  return value.map((item: unknown, index) => {
    const what = `el gasto ${index + 1}`;
    if (!isRecord(item)) invalid(`${what} no es válido`);
    const id = readId(item.id, what);
    if (seen.has(id)) invalid(`${what} está repetido`);
    seen.add(id);

    const { amount, description, dateMillis } = item;
    if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount <= 0
      || amount > MAX_AMOUNT) {
      invalid(`${what} tiene un monto inválido`);
    }
    if (typeof description !== 'string' || description.length > MAX_DESCRIPTION_LENGTH) {
      invalid(`${what} tiene una nota inválida`);
    }
    if (typeof dateMillis !== 'number' || !Number.isSafeInteger(dateMillis)) {
      invalid(`${what} tiene una fecha inválida`);
    }

    const ids = item.categoryIds;
    if (!Array.isArray(ids) || ids.length === 0) invalid(`${what} no tiene categoría`);
    if (new Set(ids).size !== ids.length) invalid(`${what} repite una categoría`);
    for (const categoryId of ids) {
      if (typeof categoryId !== 'string' || !categoryIds.has(categoryId)) {
        invalid(`${what} usa una categoría que no está en el respaldo`);
      }
    }
    return { id, amount, categoryIds: [...(ids as string[])], description, dateMillis };
  });
}

/**
 * Valida el contenido de un archivo de respaldo. Ignora campos desconocidos.
 * Cuando exista una versión 2, aquí se migrará la 1 antes de validar.
 */
export function parseBackup(text: string): BackupCheck {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: NOT_A_BACKUP };
  }
  if (!isRecord(raw) || raw.app !== BACKUP_APP) return { ok: false, error: NOT_A_BACKUP };
  if (typeof raw.version !== 'number' || !Number.isSafeInteger(raw.version) || raw.version < 1) {
    return { ok: false, error: NOT_A_BACKUP };
  }
  if (raw.version > BACKUP_VERSION) return { ok: false, error: NEWER_VERSION };

  try {
    if (typeof raw.exportedAt !== 'string' || Number.isNaN(Date.parse(raw.exportedAt))) {
      invalid('no tiene fecha de creación');
    }
    const categories = readCategories(raw.categories);
    const expenses = readExpenses(raw.expenses, new Set(categories.map(({ id }) => id)));
    return {
      ok: true,
      backup: {
        app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: raw.exportedAt, categories, expenses,
      },
    };
  } catch (error) {
    if (error instanceof InvalidBackup) return { ok: false, error: error.message };
    throw error;
  }
}
