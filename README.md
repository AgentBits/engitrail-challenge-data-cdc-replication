# EngiTrail data challenge: Change-data-capture replication

A practice challenge from the [EngiTrail](https://engitrail.com) data track. Level: **Advanced**.
Interview type: **coding**.

## The problem

An online shop keeps a read replica of its `customers` and `orders` tables for the analytics team.
The production database writes every change to a change log, and a message queue carries the log
to the replica. The queue is "at least once": it delivers changes late, out of order and
sometimes twice. The current replication job applies whatever arrives, in the order it arrives.
Last month a customer who had closed their account reappeared in the replica, because the
original insert was redelivered after the delete, and the weekly reconciliation found 312 orders
whose status didn't match production. Nobody could say which rows were wrong until the full
comparison ran overnight.

Build a replication job that ends with the replica **exactly** matching the source, whatever order
the changes arrive in, and a `verify` that says precisely where they differ.

| File             | What's in it                                                                         |
| ---------------- | ------------------------------------------------------------------------------------ |
| `src/types.ts`   | Already built: `Change`, `Row`, `Key`, `ApplyResult`, `ReplicaStatus`, `Difference`. |
| `src/tables.ts`  | Already built: the two tables, their columns, keys and `CREATE TABLE` statements.    |
| `src/db.ts`      | Already built: `openDb` and `runSql` over Node's built-in `node:sqlite`.             |
| `src/errors.ts`  | Already built: `ChangeError`.                                                        |
| `src/source.ts`  | Already built: `SourceDb`, a stand-in for production that writes the change log.     |
| `src/random.ts`  | Already built: `seededRandom` and `shuffleWithin`, for tests.                        |
| `src/replica.ts` | Build `setupReplica` and `replicaStatus`.                                            |
| `src/apply.ts`   | Build `applyBatch`.                                                                  |
| `src/verify.ts`  | Build `verify`.                                                                      |

### The change log

Each change is `{ lsn, op, table, key, row? }`:

- `lsn` (log sequence number): the source numbers its changes 1, 2, 3... across **both** tables,
  with no gaps. A higher lsn is a later change.
- `op` is `insert`, `update` or `delete`. An insert or update carries `row`: the **whole** row
  after the change, every column. A delete has no `row`.
- `table` is `customers` (key `id`, text) or `orders` (key `id`, an integer). A key belongs to its
  table: customer `"7"` and order `7` are different rows.

**What the queue promises:** every change arrives at least once. A change can arrive up to 50
places away from its lsn order, in any batch, and any change can be delivered again at any later
time. Batches are any size, including empty.

### The rules (`src/apply.ts`, `src/replica.ts`)

`setupReplica(db)` creates both tables in the replica (from `TABLES`) and your bookkeeping.
Running it again on the same database changes nothing. The replica tables hold **only live
rows**, with the source's columns; keep your bookkeeping in tables of your own (or extra columns).
All state lives in the database, so a new process can pick up from where the last one stopped.

`applyBatch(db, changes)`:

1. **Check every change first.** A change is malformed if its `lsn` isn't a positive whole
   number, its `table` isn't in `TABLES`, its `op` isn't one of the three, or it's an insert or
   update whose `row` is missing or whose key column doesn't equal `key`. A malformed change
   throws `new ChangeError(lsn, message)` and **nothing in the batch** is applied.
2. **One transaction for the whole batch.** If anything fails part-way (for example the database
   rejects a row with a `NULL` where `NOT NULL` is required), roll back so none of the batch stays,
   and throw. The replica, its bookkeeping and its watermark are exactly as before the call.
3. **Replays.** A change whose lsn was already delivered, in an earlier batch or earlier in this
   one, is a replay: count it as `replayed` and do nothing else. (The first copy of an lsn wins.)
4. **Last writer wins, per key.** For each `(table, key)`, remember the lsn of the last change you
   applied to it. A change applies only if its lsn is higher; a lower one is `stale` (it lost to a
   later change that arrived first) and does nothing.
5. **Applying.** An insert or update sets the row to the change's `row` (an update for a key the
   replica hasn't seen yet still creates the row: it carries the whole row). A delete removes the
   row and keeps a **tombstone**: the key and the delete's lsn, so a stale insert or update that
   arrives later doesn't bring the row back. A later insert (higher lsn) brings it back properly.
6. **Watermark.** The watermark is the highest lsn `L` such that every lsn from 1 to `L` has been
   delivered. Lsns delivered above it are `pending` until the gap below them fills. Move it at the
   end of each batch.
7. **Tombstone retention.** Keep a tombstone while its lsn is above the watermark. Once the
   watermark reaches it, drop it at the end of that batch: every change for that key with a lower
   lsn has already arrived, and any copy of a change at or below the watermark is a replay (rule
   3), so the tombstone can never be needed again. When nothing is missing, the replica keeps no
   tombstones at all.

`applyBatch` returns `{ applied, stale, replayed }`, which together count every change in the
batch once. `replicaStatus(db)` returns `{ watermark, pending, tombstones }`.

### Checking (`src/verify.ts`)

`verify(source, replica)` compares every table in `TABLES`, using only the columns in `TABLES`
(your bookkeeping is ignored), and returns a `Difference` for each key that doesn't match:

- `missing`: in the source, not in the replica. `extra`: in the replica, not in the source.
  Both have `columns: []`.
- `different`: in both, and `columns` lists the columns whose values differ, in the table's column
  order. Values must be identical: `NULL` and `""` differ.
- Order: tables in `TABLES` order (`customers`, then `orders`), then by key ascending (numbers by
  value, text by character code, so `"c10"` comes before `"c2"`). An identical replica gives `[]`.

## Constraints

- Use only Node's built-ins (`node:sqlite` and the like); no new packages.
- Change only `src/replica.ts`, `src/apply.ts` and `src/verify.ts`, and keep the names and types
  of their exports. Don't change the other files in `src/` or the tests.
- Keep all replica state in the database; no state in module variables.
- Each batch is applied in one transaction: all of it or none of it.
- The replica tables hold only live rows; tombstones live in your bookkeeping.

## Done means

- After any delivery the queue can make (reordered, repeated, in any batches), the replica equals
  the source once every change has arrived, and `verify` returns `[]`.
- Replays and stale changes are ignored and counted; a deleted row never comes back from a stale
  insert or update, but a later insert brings it back.
- A malformed change or a failing row rolls back the whole batch and leaves the replica unchanged.
- The watermark, pending count and tombstones follow the rules above; no tombstones are left once
  nothing is missing.
- `verify` reports every missing, extra and different row, with the differing columns, in order.
- The starter tests and the template's own tests pass, and `npm run typecheck` is clean.

## Getting started

New to this? You need [Node.js](https://nodejs.org) 22.18 or newer. Then:

```sh
npm ci
npm test            # the starter tests fail until you build the three modules
npm run typecheck
```

1. On GitHub, click **Use this template** to make your own copy of this repository.
2. In EngiTrail, open the challenge and connect your copy.
3. Plan your approach on the challenge's Plan board, then build it on the branch EngiTrail
   creates and open a pull request.

When you submit, EngiTrail runs these tests plus extra checks of the same rules on the commit you
submit. Their code isn't shown, so build to the rules above rather than to the tests.
