// The database helpers. Already built: don't change this file.
import { DatabaseSync } from "node:sqlite";
import type { Row, Value } from "./types";

/** Opens a database, in memory unless you give a file path. */
export function openDb(path = ":memory:"): DatabaseSync {
  return new DatabaseSync(path);
}

/** Runs one SQL statement and returns its rows as plain objects. */
export function runSql(db: DatabaseSync, sql: string, ...params: Value[]): Row[] {
  return db
    .prepare(sql)
    .all(...params)
    .map((row) => ({ ...row }) as Row);
}
