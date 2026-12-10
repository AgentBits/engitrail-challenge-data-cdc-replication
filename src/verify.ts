// Comparing the replica with the source. The README gives the rules.
import type { DatabaseSync } from "node:sqlite";
import { TABLES } from "./tables";
import type { Difference } from "./types";

/**
 * Build me. Every difference between the source's tables and the replica's, for every table in
 * TABLES. Only the columns in TABLES count: bookkeeping columns and tables are ignored.
 *
 * Order: tables in TABLES order (customers, then orders); within a table, by key ascending
 * (numbers by value, text by character code, so "c10" comes before "c2").
 */
export function verify(source: DatabaseSync, replica: DatabaseSync): Difference[] {
  throw new Error("verify isn't built yet");
}
