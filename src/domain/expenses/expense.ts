import type { Category } from '../categories/category';

export interface Expense {
  id: string;
  /** Colones enteros. */
  amount: number;
  categoryId: string;
  description: string;
  /** Epoch millis (UTC). */
  dateMillis: number;
}

export type NewExpense = Omit<Expense, 'id'>;

export interface ExpenseWithCategory extends Expense {
  category: Category;
}
