import { test } from "node:test";
import assert from "node:assert/strict";
import {
  browserRepository,
  sqliteRepository,
  type SqlConnection,
} from "../src/platform/storage";
import { demoData, emptyData } from "../src/model";
test("web repository preserves the existing browser key and refuses corrupt input", async () => {
  const map = new Map<string, string>();
  const repo = browserRepository({
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  });
  assert.equal(await repo.load(), null);
  const d = demoData();
  await repo.save(d);
  assert.deepEqual(await repo.load(), d);
  assert.ok(map.has("golale-v1"));
  map.set("golale-v1", "broken");
  await assert.rejects(repo.load());
  assert.equal(map.get("golale-v1"), "broken");
});
test("SQLite save is one parameterized atomic snapshot and round-trips data", async () => {
  let payload: string | null = null;
  let sql = "";
  let writes = 0;
  const db: SqlConnection = {
    async select<T>() {
      return (payload ? [{ payload }] : []) as T;
    },
    async execute(query, values) {
      sql = query;
      payload = values![0] as string;
      writes++;
    },
  };
  const repo = sqliteRepository(db);
  assert.equal(await repo.load(), null);
  const data = demoData();
  data.students[0].name = "O'Brien; DROP TABLE app_state";
  await repo.save(data);
  assert.deepEqual(await repo.load(), data);
  assert.equal(writes, 1);
  assert.ok(sql.includes("ON CONFLICT"));
  assert.ok(!sql.includes("O'Brien"));
  await repo.save(emptyData());
  assert.deepEqual(await repo.load(), emptyData());
});
test("write failure is surfaced rather than silently falling back to browser storage", async () => {
  const repo = sqliteRepository({
    async select<T>() {
      return [] as T;
    },
    async execute() {
      throw new Error("Disk full");
    },
  });
  await assert.rejects(repo.save(emptyData()), /Disk full/);
});
