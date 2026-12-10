// The replica's tables and its bookkeeping. The README gives the rules.
import type { DatabaseSync } from "node:sqlite";
import type { ReplicaStatus } from "./types";

/**
 * Build me. Gets a replica database ready: creates every table in TABLES (src/tables.ts) and
 * whatever bookkeeping you need (the lsn applied for each key, tombstones, the watermark...).
 * Running it again on a database it already set up changes nothing.
 *
 * Hints:
 * - Keep every piece of state in the database, not in variables: the job can restart at any time
 *   and a new process must carry on where the last one stopped.
 * - The replica tables hold only live rows, with the same columns as the source. Keep the
 *   bookkeeping in tables of your own (or in extra columns).
 */
export function setupReplica(db: DatabaseSync): void {
  throw new Error("setupReplica isn't built yet");
}

/** Build me. The replica's watermark, pending lsns and tombstones (see ReplicaStatus). */
export function replicaStatus(db: DatabaseSync): ReplicaStatus {
  throw new Error("replicaStatus isn't built yet");
}
