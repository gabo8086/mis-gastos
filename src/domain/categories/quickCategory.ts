import type { Category } from './category';

/** «Otros», una de las categorías iniciales. */
export const DEFAULT_QUICK_CATEGORY_ID = '5b0f6f0e-0008-4c1a-9a51-6d6973676108';

/** Categoría del gasto rápido; si la elegida ya no existe, la más usada. */
export function resolveQuickCategory(
  categories: readonly Category[],
  preferredId: string,
): Category | null {
  return categories.find(({ id }) => id === preferredId) ?? categories[0] ?? null;
}
