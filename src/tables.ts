// The replicated tables. Already built: don't change this file.

export interface TableDef {
  /** The primary key column. */
  key: string;
  /** Every column, in order. */
  columns: string[];
  /** The CREATE TABLE statement, used for the source and for the replica. */
  ddl: string;
}

/**
 * The tables the source sends changes for, in the order verify reports them. There are no
 * foreign keys: an order can arrive before its customer, so the replica can't enforce one.
 */
export const TABLES: Record<string, TableDef> = {
  customers: {
    key: "id",
    columns: ["id", "name", "email", "tier"],
    ddl: `CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      tier TEXT NOT NULL
    )`,
  },
  orders: {
    key: "id",
    columns: ["id", "customer_id", "total_cents", "status", "note"],
    ddl: `CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY,
      customer_id TEXT NOT NULL,
      total_cents INTEGER NOT NULL,
      status TEXT NOT NULL,
      note TEXT
    )`,
  },
};
