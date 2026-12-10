import { expect, it } from "vitest";
import { applyBatch } from "../../../src/apply";
import { openDb, runSql } from "../../../src/db";
import { setupReplica } from "../../../src/replica";
import { SourceDb } from "../../../src/source";
import { verify } from "../../../src/verify";

const ana = { id: "c1", name: "Ana", email: "ana@example.com", tier: "free" };

function replica() {
  const db = openDb();
  setupReplica(db);
  return db;
}

it("applies inserts, updates and deletes in order", () => {
  const source = new SourceDb();
  source.insert("customers", ana);
  source.insert("customers", { id: "c2", name: "Bo", email: "bo@example.com", tier: "free" });
  source.update("customers", "c1", { tier: "pro" });
  source.delete("customers", "c2");
  const db = replica();
  expect(applyBatch(db, source.log)).toEqual({ applied: 4, stale: 0, replayed: 0 });
  expect(runSql(db, "SELECT id, name, email, tier FROM customers")).toEqual([
    { ...ana, tier: "pro" },
  ]);
  expect(verify(source.db, db)).toEqual([]);
});

it("ignores a replayed change and a stale one", () => {
  const source = new SourceDb();
  const insert = source.insert("customers", ana);
  const update = source.update("customers", "c1", { name: "Ana Lima" });
  const db = replica();
  applyBatch(db, [update]);
  expect(applyBatch(db, [insert, update])).toEqual({ applied: 0, stale: 1, replayed: 1 });
  expect(verify(source.db, db)).toEqual([]);
});

it("verify reports a row the replica is missing", () => {
  const source = new SourceDb();
  const first = source.insert("customers", ana);
  source.insert("orders", {
    id: 5,
    customer_id: "c1",
    total_cents: 900,
    status: "new",
    note: null,
  });
  const db = replica();
  applyBatch(db, [first]);
  expect(verify(source.db, db)).toEqual([
    { table: "orders", key: 5, kind: "missing", columns: [] },
  ]);
});
