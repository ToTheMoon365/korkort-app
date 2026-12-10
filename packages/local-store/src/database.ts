/** A value that SQLite stores. Booleans are stored as 0 and 1. */
export type SqlValue = string | number | null;

/**
 * The synchronous part of expo-sqlite's `SQLiteDatabase` that the store uses,
 * so that the app can pass its database as it is. The tests give the store
 * the SQLite built into Node.js through the same methods.
 */
export interface Database {
  /** Runs one or more statements without parameters. */
  execSync(source: string): void;
  /** Runs one statement with positional parameters. */
  runSync(source: string, params: SqlValue[]): unknown;
  /** Returns every row of a query. */
  getAllSync<Row>(source: string, params: SqlValue[]): Row[];
  /** Runs the task in a transaction, and rolls it back when the task throws. */
  withTransactionSync(task: () => void): void;
}
