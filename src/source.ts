// A stand-in for the source database: it changes its own tables and writes the change log.
// Already built: don't change this file. Tests use it to make change histories.
import type { DatabaseSync } from "node:sqlite";
import { openDb, runSql } from "./db";
import { TABLES } from "./tables";
import type { Change, Key, Row } from "./types";

export class SourceDb {
  readonly db: DatabaseSync = openDb();
  /** Every change so far, in lsn order (1, 2, 3...). */
  readonly log: Change[] = [];

  constructor() {
    for (const def of Object.values(TABLES)) this.db.exec(def.ddl);
  }

  /** Inserts a new row (every column) and logs it. */
  insert(table: string, row: Row): Change {
    const def = tableDef(table);
    const cols = def.columns;
    this.db
      .prepare(
        `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
      )
      .run(...cols.map((c) => row[c] ?? null));
    return this.record("insert", table, row[def.key] as Key);
  }

  /** Changes some columns of an existing row and logs the whole row after the change. */
  update(table: string, key: Key, patch: Row): Change {
    const def = tableDef(table);
    const before = this.get(table, key);
    if (!before) throw new Error(`no ${table} row with key ${key}`);
    const after = { ...before, ...patch, [def.key]: key };
    const cols = def.columns.filter((c) => c !== def.key);
    this.db
      .prepare(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE ${def.key} = ?`)
      .run(...cols.map((c) => after[c] ?? null), key);
    return this.record("update", table, key);
  }

  /** Deletes a row and logs it. */
  delete(table: string, key: Key): Change {
    const def = tableDef(table);
    if (!this.get(table, key)) throw new Error(`no ${table} row with key ${key}`);
    this.db.prepare(`DELETE FROM ${table} WHERE ${def.key} = ?`).run(key);
    return this.record("delete", table, key);
  }

  /** The current row for a key, or undefined. */
  get(table: string, key: Key): Row | undefined {
    const def = tableDef(table);
    return runSql(this.db, `SELECT * FROM ${table} WHERE ${def.key} = ?`, key)[0];
  }

  /** The keys currently in a table, in key order. */
  keys(table: string): Key[] {
    const def = tableDef(table);
    return runSql(this.db, `SELECT ${def.key} AS k FROM ${table} ORDER BY ${def.key}`).map(
      (r) => r.k as Key,
    );
  }

  private record(op: Change["op"], table: string, key: Key): Change {
    const change: Change = { lsn: this.log.length + 1, op, table, key };
    if (op !== "delete") change.row = this.get(table, key);
    this.log.push(change);
    return structuredClone(change);
  }
}

function tableDef(table: string) {
  const def = TABLES[table];
  if (!def) throw new Error(`unknown table ${table}`);
  return def;
}
