import { expect, it } from "vitest";
import { seededRandom, shuffleWithin } from "../src/random";
import { SourceDb } from "../src/source";

it("the source logs every change with lsns 1, 2, 3... and the whole row after it", () => {
  const source = new SourceDb();
  source.insert("customers", { id: "c1", name: "Ana", email: "ana@example.com", tier: "free" });
  source.update("customers", "c1", { tier: "pro" });
  source.insert("orders", {
    id: 7,
    customer_id: "c1",
    total_cents: 1200,
    status: "new",
    note: null,
  });
  source.delete("customers", "c1");
  expect(source.log.map((c) => [c.lsn, c.op, c.table, c.key])).toEqual([
    [1, "insert", "customers", "c1"],
    [2, "update", "customers", "c1"],
    [3, "insert", "orders", 7],
    [4, "delete", "customers", "c1"],
  ]);
  expect(source.log[1].row).toEqual({
    id: "c1",
    name: "Ana",
    email: "ana@example.com",
    tier: "pro",
  });
  expect(source.log[3].row).toBeUndefined();
  expect(source.keys("customers")).toEqual([]);
  expect(source.keys("orders")).toEqual([7]);
});

it("seeded shuffles repeat, and never move an item further than the window", () => {
  const items = Array.from({ length: 200 }, (_, i) => i);
  const a = shuffleWithin(items, 5, seededRandom(42));
  expect(shuffleWithin(items, 5, seededRandom(42))).toEqual(a);
  expect([...a].sort((x, y) => x - y)).toEqual(items);
  a.forEach((item, at) => expect(Math.abs(item - at)).toBeLessThanOrEqual(5));
});
