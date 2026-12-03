import type { Category } from '../../domain/categories/category';
import type { NewExpense } from '../../domain/expenses/expense';
import type { SinpeDetection } from '../../domain/sinpe/bcrSms';
import type { Database } from '../db/database';
import { insertExpenseInTransaction } from '../expenses/expenseRepository';

export interface PendingSinpe extends SinpeDetection {
  /** Ya hay un gasto por el mismo monto ese día: puede que se registrara a mano. */
  possibleDuplicate: boolean;
}

/** Guarda los nuevos; un comprobante que ya existe no se toca. Devuelve cuántos se agregaron. */
export async function saveDetections(
  db: Database,
  detections: readonly SinpeDetection[],
): Promise<number> {
  let added = 0;
  await db.withTransactionAsync(async () => {
    for (const { receipt, amount, recipient, phone, reason, dateMillis } of detections) {
      const result = await db.getFirstAsync<{ found: number }>(
        'SELECT 1 AS found FROM sinpe_detections WHERE receipt = ?',
        [receipt],
      );
      if (result) continue;
      await db.runAsync(
        `INSERT INTO sinpe_detections (receipt, amount, recipient, phone, reason, dateMillis)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [receipt, amount, recipient, phone, reason, dateMillis],
      );
      added++;
    }
  });
  return added;
}

/** Del más reciente al más antiguo. `dayRange` da el día local de cada SINPE. */
export async function listPendingSinpe(
  db: Database,
  dayRange: (millis: number) => { start: number; end: number },
): Promise<PendingSinpe[]> {
  const rows = await db.getAllAsync<SinpeDetection>(
    `SELECT receipt, amount, recipient, phone, reason, dateMillis
       FROM sinpe_detections
      WHERE status = 'pending'
      ORDER BY dateMillis DESC, rowid DESC`,
    [],
  );
  const pending: PendingSinpe[] = [];
  for (const row of rows) {
    const { start, end } = dayRange(row.dateMillis);
    const similar = await db.getFirstAsync<{ found: number }>(
      `SELECT 1 AS found FROM expenses e
        WHERE e.amount = ? AND e.dateMillis >= ? AND e.dateMillis < ?
          AND NOT EXISTS (SELECT 1 FROM sinpe_detections s WHERE s.expenseId = e.id)`,
      [row.amount, start, end],
    );
    pending.push({ ...row, possibleDuplicate: similar !== null });
  }
  return pending;
}

export async function countPendingSinpe(db: Database): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>(
    "SELECT COUNT(*) AS total FROM sinpe_detections WHERE status = 'pending'",
    [],
  );
  return row?.total ?? 0;
}

export async function getSinpe(db: Database, receipt: string): Promise<SinpeDetection | null> {
  return db.getFirstAsync<SinpeDetection>(
    `SELECT receipt, amount, recipient, phone, reason, dateMillis
       FROM sinpe_detections WHERE receipt = ?`,
    [receipt],
  );
}

/**
 * Categorías del último SINPE aceptado al mismo número, o a la misma persona si no se
 * conoce el número. Vacío si nunca se le envió.
 */
export async function suggestSinpeCategories(
  db: Database,
  { phone, recipient }: Pick<SinpeDetection, 'phone' | 'recipient'>,
): Promise<Category[]> {
  const last = await db.getFirstAsync<{ expenseId: string }>(
    `SELECT expenseId FROM sinpe_detections
      WHERE status = 'added' AND expenseId IS NOT NULL
        AND (CASE WHEN ? IS NOT NULL THEN phone = ? ELSE recipient = ? END)
      ORDER BY dateMillis DESC
      LIMIT 1`,
    [phone, phone, recipient],
  );
  if (!last) return [];
  return db.getAllAsync<Category>(
    `SELECT c.id, c.name FROM expense_categories ec
       JOIN categories c ON c.id = ec.categoryId
      WHERE ec.expenseId = ?
      ORDER BY ec.rowid`,
    [last.expenseId],
  );
}

/** Guarda el gasto y marca el SINPE como agregado, todo o nada. Devuelve el id del gasto. */
export async function addSinpeExpense(
  db: Database,
  receipt: string,
  expense: NewExpense,
): Promise<string> {
  let id = '';
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ status: string }>(
      'SELECT status FROM sinpe_detections WHERE receipt = ?',
      [receipt],
    );
    if (row?.status !== 'pending') throw new Error('El SINPE ya no está pendiente.');
    id = await insertExpenseInTransaction(db, expense);
    await db.runAsync(
      "UPDATE sinpe_detections SET status = 'added', expenseId = ? WHERE receipt = ?",
      [id, receipt],
    );
  });
  return id;
}

export async function setSinpeStatus(
  db: Database,
  receipt: string,
  status: 'pending' | 'dismissed',
): Promise<void> {
  await db.runAsync(
    "UPDATE sinpe_detections SET status = ?, expenseId = NULL WHERE receipt = ? AND status != 'added'",
    [status, receipt],
  );
}
