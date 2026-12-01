import type { Database, SqlValue } from '../data/db/database';

interface NodeStatement {
  run(...params: SqlValue[]): unknown;
  all(...params: SqlValue[]): unknown[];
  get(...params: SqlValue[]): unknown;
}

interface NodeSqlite {
  exec(sql: string): void;
  prepare(sql: string): NodeStatement;
  close(): void;
}

/** Base en memoria para tests, sobre el SQLite incluido en Node. */
export function createNodeDatabase(): Database & { close(): void } {
  const { DatabaseSync } = jest.requireActual<{
    DatabaseSync: new (path: string, options?: object) => NodeSqlite;
  }>('node:sqlite');
  // SQLite trae las llaves foráneas apagadas; así los tests verifican que la app las active.
  const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
  return {
    execAsync: async (sql) => db.exec(sql),
    runAsync: async (sql, params) => db.prepare(sql).run(...params),
    getAllAsync: async <T>(sql: string, params: SqlValue[]) =>
      db.prepare(sql).all(...params).map((row) => ({ ...(row as object) })) as T[],
    getFirstAsync: async <T>(sql: string, params: SqlValue[]) =>
      (db.prepare(sql).get(...params) as T | undefined) ?? null,
    withTransactionAsync: async (task) => {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => db.close(),
  };
}
