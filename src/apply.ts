// Applying a batch of changes to the replica. The README gives the rules.
import type { DatabaseSync } from "node:sqlite";
import { ChangeError } from "./errors";
import { TABLES } from "./tables";
import type { ApplyResult, Change } from "./types";

/**
 * Build me. Applies one batch of changes (in the order they arrived, which is not lsn order) to a
 * replica that setupReplica has set up, in ONE transaction.
 *
 * Hints:
 * - Check every change first; a malformed one throws new ChangeError(change.lsn, "...").
 * - A change whose lsn was already delivered is a replay: count it and do nothing.
 * - Otherwise compare with the lsn last applied for that table and key (a live row or a
 *   tombstone). Lower: the change is stale. Higher (or nothing known): apply it.
 * - An insert or update sets the row to the change's row; a delete removes the row and leaves a
 *   tombstone.
 * - At the end of the batch, move the watermark up and drop the tombstones the README says you
 *   can drop.
 * - Anything goes wrong: ROLLBACK, so none of the batch stays, and throw.
 */
export function applyBatch(db: DatabaseSync, changes: Change[]): ApplyResult {
  throw new Error("applyBatch isn't built yet");
}
