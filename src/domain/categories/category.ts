export interface Category {
  id: string;
  name: string;
}

export interface CategoryUsage extends Category {
  expenseCount: number;
}

/** "Ocio + Comida" */
export function formatCategoryNames(categories: readonly Category[]): string {
  return categories.map(({ name }) => name).join(' + ');
}
