import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import {
  deleteCategory, insertCategory, renameCategory,
} from '../../data/categories/categoryRepository';
import { deleteExpense, insertExpense, updateExpense } from '../../data/expenses/expenseRepository';
import {
  loadQuickCategoryId, saveQuickCategoryId,
} from '../../data/preferences/quickCategoryPreference';
import { monthOf, type Month } from '../../domain/dates/dates';
import type { NewExpense } from '../../domain/expenses/expense';

interface ExpensesContextValue {
  /** Mes que se está viendo en el inicio. */
  month: Month;
  setMonth: (month: Month) => void;
  /** Cambia cada vez que cambian los gastos o los nombres de sus categorías. */
  revision: number;
  /** Guarda el gasto, muestra su mes y devuelve su id. */
  addExpense: (expense: NewExpense) => Promise<string>;
  /** Actualiza el gasto y muestra su mes. */
  editExpense: (id: string, expense: NewExpense) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  /** Cambia cada vez que se crea, renombra o elimina una categoría. */
  categoriesRevision: number;
  /** Guarda la categoría y devuelve su id. */
  addCategory: (name: string) => Promise<string>;
  editCategory: (id: string, name: string) => Promise<void>;
  /** Elimina la categoría y pasa sus gastos a `moveToId`, si tiene. */
  removeCategory: (id: string, moveToId: string | null) => Promise<void>;
  /** Cambia la categoría con la que se guarda el gasto rápido. */
  setQuickCategory: (id: string) => Promise<void>;
}

const ExpensesContext = createContext<ExpensesContextValue | null>(null);

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [month, setMonth] = useState(() => monthOf(Date.now()));
  const [revision, setRevision] = useState(0);
  const [categoriesRevision, setCategoriesRevision] = useState(0);

  const addExpense = useCallback(async (expense: NewExpense) => {
    const id = await insertExpense(db, expense);
    setMonth(monthOf(expense.dateMillis));
    setRevision((current) => current + 1);
    return id;
  }, [db]);

  const editExpense = useCallback(async (id: string, expense: NewExpense) => {
    await updateExpense(db, id, expense);
    setMonth(monthOf(expense.dateMillis));
    setRevision((current) => current + 1);
  }, [db]);

  const removeExpense = useCallback(async (id: string) => {
    await deleteExpense(db, id);
    setRevision((current) => current + 1);
  }, [db]);

  const addCategory = useCallback(async (name: string) => {
    const id = await insertCategory(db, name);
    setCategoriesRevision((current) => current + 1);
    return id;
  }, [db]);

  const categoriesChanged = useCallback(() => {
    setCategoriesRevision((current) => current + 1);
    setRevision((current) => current + 1);
  }, []);

  const editCategory = useCallback(async (id: string, name: string) => {
    await renameCategory(db, id, name);
    categoriesChanged();
  }, [db, categoriesChanged]);

  const removeCategory = useCallback(async (id: string, moveToId: string | null) => {
    await deleteCategory(db, id, moveToId);
    if (moveToId !== null && (await loadQuickCategoryId()) === id) {
      // Si no se puede guardar, el gasto rápido usa la categoría más usada.
      await saveQuickCategoryId(moveToId).catch(() => undefined);
    }
    categoriesChanged();
  }, [db, categoriesChanged]);

  const setQuickCategory = useCallback(async (id: string) => {
    await saveQuickCategoryId(id);
    setCategoriesRevision((current) => current + 1);
  }, []);

  const value = useMemo(
    () => ({
      month, setMonth, revision, addExpense, editExpense, removeExpense,
      categoriesRevision, addCategory, editCategory, removeCategory, setQuickCategory,
    }),
    [
      month, revision, addExpense, editExpense, removeExpense,
      categoriesRevision, addCategory, editCategory, removeCategory, setQuickCategory,
    ],
  );
  return <ExpensesContext.Provider value={value}>{children}</ExpensesContext.Provider>;
}

export function useExpenses(): ExpensesContextValue {
  const value = useContext(ExpensesContext);
  if (!value) throw new Error('useExpenses debe usarse dentro de ExpensesProvider');
  return value;
}
