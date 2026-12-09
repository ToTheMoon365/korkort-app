// Gives the store the SQLite built into Node.js through the same synchronous
// methods that expo-sqlite has on the device.
import { DatabaseSync } from 'node:sqlite';

import type { Database, SqlValue } from '../src/index.ts';

export function memoryDatabase(): Database & { close(): void } {
  const db = new DatabaseSync(':memory:');
  return {
    execSync(source: string) {
      db.exec(source);
    },
    runSync(source: string, params: SqlValue[]) {
      return db.prepare(source).run(...params);
    },
    getAllSync<Row>(source: string, params: SqlValue[]) {
      return db.prepare(source).all(...params) as Row[];
    },
    withTransactionSync(task: () => void) {
      db.exec('BEGIN');
      try {
        task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close() {
      db.close();
    },
  };
}
