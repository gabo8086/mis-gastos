import type { Database } from './database';

const NEW_UUID = `
  SELECT lower(
    substr(h, 1, 8) || '-' || substr(h, 9, 4) || '-4' || substr(h, 14, 3) || '-' ||
    substr('89ab', 1 + (abs(random()) % 4), 1) || substr(h, 18, 3) || '-' || substr(h, 21, 12)
  ) AS id
  FROM (SELECT hex(randomblob(16)) AS h)`;

/** Genera un UUID v4 con SQLite. */
export async function newUuid(db: Database): Promise<string> {
  const row = await db.getFirstAsync<{ id: string }>(NEW_UUID, []);
  if (!row) throw new Error('No se pudo generar el id.');
  return row.id;
}
