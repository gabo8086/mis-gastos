function formatCount(count: number, singular: string, plural: string): string {
  const grouped = count.toString().replace(/\B(?=(\d{3})+$)/g, ' ');
  return `${grouped} ${count === 1 ? singular : plural}`;
}

/** "1 gasto", "1 240 gastos". */
export function expensesLabel(count: number): string {
  return formatCount(count, 'gasto', 'gastos');
}

/** "1 categoría", "9 categorías". */
export function categoriesLabel(count: number): string {
  return formatCount(count, 'categoría', 'categorías');
}
