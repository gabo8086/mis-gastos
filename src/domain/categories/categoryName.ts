import type { Category } from './category';

export const MAX_CATEGORY_NAME_LENGTH = 24;

export type CategoryNameCheck = { ok: true; name: string } | { ok: false; error: string };

function clean(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** Iguala nombres que solo difieren en mayúsculas, tildes o espacios. */
function comparable(name: string): string {
  return clean(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Dos nombres que solo difieren en may\u00fasculas, tildes o espacios son el mismo. */
export function isSameCategoryName(a: string, b: string): boolean {
  return comparable(a) === comparable(b);
}

/** Para renombrar, `existing` no debe incluir la propia categoría. */
export function checkCategoryName(input: string, existing: readonly Category[]): CategoryNameCheck {
  const name = clean(input);
  if (name === '') return { ok: false, error: 'Escribe un nombre' };
  if (name.length > MAX_CATEGORY_NAME_LENGTH) {
    return { ok: false, error: `Usa máximo ${MAX_CATEGORY_NAME_LENGTH} letras` };
  }
  const repeated = existing.find((category) => comparable(category.name) === comparable(name));
  if (repeated) return { ok: false, error: `Ya existe la categoría «${repeated.name}»` };
  return { ok: true, name };
}
