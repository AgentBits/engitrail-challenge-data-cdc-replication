// Shared types for the replication job. Already built: don't change this file.

/** A column value as SQLite gives it back. */
export type Value = string | number | null;

/** One row: column name to value. */
export type Row = Record<string, Value>;

/** A primary key value: text for customers, an integer for orders. */
export type Key = string | number;

/**
 * One change from the source's change log.
 *
 * - `lsn` is the log sequence number. The source numbers its changes 1, 2, 3... across all
 *   tables, with no gaps: a higher lsn is a later change.
 * - `insert` and `update` carry the whole row after the change in `row` (every column, including
 *   the key column), not just the columns that changed.
 * - `delete` has no `row`.
 */
export interface Change {
  lsn: number;
  op: "insert" | "update" | "delete";
  table: string;
  key: Key;
  row?: Row;
}

/** What one applyBatch call did with its changes. Every change is counted exactly once. */
export interface ApplyResult {
  applied: number; // changes that changed the replica's state for their key
  stale: number; // first deliveries that lost to a later change already applied for the same key
  replayed: number; // changes whose lsn had already been delivered (in an earlier batch or this one)
}

/** Where the replica has got to. */
export interface ReplicaStatus {
  /** The highest lsn L such that every change 1..L has been delivered. 0 before any. */
  watermark: number;
  /** How many delivered lsns are above the watermark (they arrived ahead of a gap). */
  pending: number;
  /** How many tombstones (deleted keys still remembered) the replica keeps. */
  tombstones: number;
}

/** One way the replica differs from the source. */
export interface Difference {
  table: string;
  key: Key;
  /** missing: in the source only. extra: in the replica only. different: in both, values differ. */
  kind: "missing" | "extra" | "different";
  /** For "different", the columns whose values differ, in the table's column order; else []. */
  columns: string[];
}
