import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { listCategories, listCategoryUsage } from '../../data/categories/categoryRepository';
import type { Database } from '../../data/db/database';
import { loadQuickCategoryId } from '../../data/preferences/quickCategoryPreference';
import { resolveQuickCategory } from '../../domain/categories/quickCategory';
import { getExpense, listExpensesBetween } from '../../data/expenses/expenseRepository';
import {
  countPendingSinpe, getSinpe, listPendingSinpe, suggestSinpeCategories,
} from '../../data/sinpe/sinpeRepository';
import type { Category } from '../../domain/categories/category';
import { isSameCategoryName } from '../../domain/categories/categoryName';
import { addDays, monthRange, startOfDay } from '../../domain/dates/dates';
import type { SinpeDetection } from '../../domain/sinpe/bcrSms';
import { useSinpe } from '../sinpe/SinpeProvider';
import { useExpenses } from './ExpensesProvider';

type QueryState<T> =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; data: T };

function useQuery<T>(load: (db: Database) => Promise<T>): QueryState<T> {
  const db = useSQLiteContext();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ data?: T; failed: boolean }>({ failed: false });

  useEffect(() => {
    let active = true;
    load(db).then(
      (data) => { if (active) setState({ data, failed: false }); },
      () => { if (active) setState({ failed: true }); },
    );
    return () => { active = false; };
  }, [db, load, attempt]);

  if (state.failed) return { status: 'error', retry: () => setAttempt((current) => current + 1) };
  if (state.data === undefined) return { status: 'loading' };
  return { status: 'ready', data: state.data };
}

/**
 * El orden por uso se lee al abrir la pantalla y no cambia al guardar un gasto,
 * para que las categorías no se muevan mientras se usan.
 */
export function useCategories() {
  const { categoriesRevision } = useExpenses();
  const load = useCallback(
    (db: Database) => listCategories(db),
    // `categoriesRevision` fuerza una nueva lectura si cambian las categorías.
    [categoriesRevision],
  );
  return useQuery(load);
}

/** Categorías con su cantidad de gastos, para administrarlas. */
export function useCategoryUsage() {
  const { categoriesRevision } = useExpenses();
  const load = useCallback((db: Database) => listCategoryUsage(db), [categoriesRevision]);
  return useQuery(load);
}

/** Categoría con la que se guarda el gasto rápido. */
export function useQuickCategory() {
  const { categoriesRevision } = useExpenses();
  const load = useCallback(
    async (db: Database) => resolveQuickCategory(await listCategories(db), await loadQuickCategoryId()),
    // `categoriesRevision` fuerza una nueva lectura si cambia la elegida.
    [categoriesRevision],
  );
  return useQuery(load);
}

/** Lee el gasto una sola vez, para que no cambie mientras se edita. */
export function useExpense(id: string) {
  const load = useCallback((db: Database) => getExpense(db, id), [id]);
  return useQuery(load);
}

/** Los datos traen su propio mes para no mezclarlos con otro al cambiar de mes. */
export function useMonthExpenses() {
  const { month, revision } = useExpenses();
  const load = useCallback(
    async (db: Database) => {
      const { start, end } = monthRange(month);
      return { month, expenses: await listExpensesBetween(db, start, end) };
    },
    // `revision` fuerza una nueva lectura tras guardar o eliminar.
    [month, revision],
  );
  return useQuery(load);
}

const localDay = (millis: number) => ({ start: startOfDay(millis), end: addDays(millis, 1) });

/** SINPE detectados que esperan que el usuario los agregue o los descarte. */
export function usePendingSinpe() {
  const { revision } = useExpenses();
  const { revision: sinpeRevision } = useSinpe();
  const load = useCallback(
    (db: Database) => listPendingSinpe(db, localDay),
    // También cambia si se guarda un gasto, por el aviso de posible duplicado.
    [revision, sinpeRevision],
  );
  return useQuery(load);
}

export function usePendingSinpeCount() {
  const { revision } = useExpenses();
  const { revision: sinpeRevision } = useSinpe();
  const load = useCallback((db: Database) => countPendingSinpe(db), [revision, sinpeRevision]);
  return useQuery(load);
}

export interface SinpeDraft {
  detection: SinpeDetection;
  /** Las del último SINPE a la misma persona, o la categoría «SINPE» si existe. */
  categoryIds: string[];
}

/** Lee el SINPE una sola vez, para que no cambie mientras se completa el gasto. */
export function useSinpeDraft(receipt: string) {
  const load = useCallback(async (db: Database): Promise<SinpeDraft | null> => {
    const detection = await getSinpe(db, receipt);
    if (!detection) return null;
    const suggested = await suggestSinpeCategories(db, detection);
    const categoryIds =
      suggested.length > 0 ? suggested.map(({ id }) => id) : await sinpeCategory(db);
    return { detection, categoryIds };
  }, [receipt]);
  return useQuery(load);
}

/** La categoría llamada «SINPE», si el usuario no la borró ni la renombró. */
async function sinpeCategory(db: Database): Promise<string[]> {
  const categories: Category[] = await listCategories(db);
  const match = categories.find(({ name }) => isSameCategoryName(name, 'SINPE'));
  return match ? [match.id] : [];
}
