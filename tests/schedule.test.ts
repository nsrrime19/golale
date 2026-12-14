import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  classOnDay,
  classesOverlap,
  demoData,
  validData,
  validClassDays,
  parseData,
} from "../src/model";
import { WeekdayPicker } from "../src/WeekdayPicker";
import { browserRepository, sqliteRepository } from "../src/platform/storage";
const days = ["شنبه", "دوشنبه", "چهارشنبه"];
function legacy() {
  const data = demoData();
  return {
    ...data,
    version: 1,
    classes: data.classes.map(({ days, ...rest }) => ({
      ...rest,
      day: days[0],
    })),
  };
}
test("one or several weekdays work; empty, invalid and duplicate selections are rejected", () => {
  assert.ok(validClassDays(days));
  assert.ok(validClassDays(["جمعه"]));
  for (const value of [[], ["Saturday"], ["شنبه", "شنبه"], null, "شنبه"])
    assert.equal(validClassDays(value), false);
  const data = demoData();
  data.classes[0].days = days;
  assert.ok(validData(data));
  data.classes[0].days = [];
  assert.equal(validData(data), false);
});
test("each selected day appears in today schedule, not just first day", () => {
  const c = { days };
  for (const day of days) assert.equal(classOnDay(c, day), true);
  assert.equal(classOnDay(c, "یکشنبه"), false);
});
test("teacher conflict checks every common weekday and respects time boundaries", () => {
  const c = { teacherId: "t1", days, time: "09:00", end: "11:00" };
  assert.equal(
    classesOverlap(c, {
      ...c,
      days: ["چهارشنبه"],
      time: "10:30",
      end: "12:00",
    }),
    true,
  );
  assert.equal(classesOverlap(c, { ...c, days: ["یکشنبه"] }), false);
  assert.equal(classesOverlap(c, { ...c, teacherId: "t2" }), false);
  assert.equal(classesOverlap(c, { ...c, time: "11:00", end: "12:00" }), false);
  assert.equal(classesOverlap(c, { ...c, time: "08:00", end: "09:00" }), false);
});
test("v1 snapshot upgrades without changing source, students, sessions or payments", () => {
  const old = legacy(),
    before = JSON.stringify(old);
  const upgraded = parseData(old);
  assert.equal(upgraded.version, 2);
  assert.deepEqual(upgraded.classes[0].days, [old.classes[0].day]);
  assert.equal("day" in upgraded.classes[0], false);
  assert.deepEqual(upgraded.students, old.students);
  assert.deepEqual(upgraded.transactions, old.transactions);
  assert.deepEqual(upgraded.sessions, old.sessions);
  assert.equal(JSON.stringify(old), before);
  assert.deepEqual(parseData(upgraded), upgraded);
  const bad = legacy();
  bad.classes[0].day = "";
  assert.throws(() => parseData(bad));
});
test("browser and SQLite both read previous one-day snapshots without overwriting them", async () => {
  const old = JSON.stringify(legacy());
  let stored = old;
  const web = browserRepository({
    getItem: () => stored,
    setItem: (_k, value) => {
      stored = value;
    },
  });
  const migrated = await web.load();
  assert.ok(migrated);
  assert.equal(migrated.version, 2);
  assert.equal(stored, old);
  await web.save(migrated);
  assert.equal(JSON.parse(stored).version, 2);
  const sql = sqliteRepository({
    async select<T>() {
      return [{ payload: old }] as T;
    },
    async execute() {
      throw new Error("read must not write");
    },
  });
  assert.equal((await sql.load())?.version, 2);
});
test("weekday picker exposes seven checkboxes and checks all saved days", () => {
  const html = renderToStaticMarkup(
    createElement(WeekdayPicker, { defaultDays: days }),
  );
  assert.equal((html.match(/type="checkbox"/g) || []).length, 7);
  assert.equal((html.match(/checked=""/g) || []).length, 3);
  assert.ok(html.includes('name="days"'));
  assert.ok(html.includes("روزهای برگزاری کلاس"));
});
