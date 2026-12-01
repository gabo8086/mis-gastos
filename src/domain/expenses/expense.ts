import type { Category } from '../categories/category';

export interface NewExpense {
  /** Colones enteros. */
  amount: number;
  /** Al menos una, sin repetir. */
  categoryIds: string[];
  description: string;
  /** Epoch millis (UTC). */
  dateMillis: number;
}

export interface Expense extends Omit<NewExpense, 'categoryIds'> {
  id: string;
  categories: Category[];
}
