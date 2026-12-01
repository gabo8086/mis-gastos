export interface Category {
  id: string;
  name: string;
}

/** "Ocio + Comida" */
export function formatCategoryNames(categories: readonly Category[]): string {
  return categories.map(({ name }) => name).join(' + ');
}
