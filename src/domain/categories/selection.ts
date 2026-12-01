import type { Category } from './category';

/** Marca la categoría, o la quita si ya estaba marcada. */
export function toggleCategory(selectedIds: readonly string[], id: string): string[] {
  return selectedIds.includes(id)
    ? selectedIds.filter((selected) => selected !== id)
    : [...selectedIds, id];
}

/**
 * Las primeras `limit` categorías más las marcadas. Si solo se ocultaría una,
 * se muestran todas.
 */
export function visibleCategories(
  categories: readonly Category[],
  selectedIds: readonly string[],
  limit: number,
): Category[] {
  if (categories.length <= limit + 1) return [...categories];
  return categories.filter(({ id }, index) => index < limit || selectedIds.includes(id));
}
