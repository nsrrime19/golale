import { test } from "node:test";
import assert from "node:assert/strict";
import { demoData, validData } from "../src/model";
import { updateClassroom } from "../src/classrooms";
test("existing class can edit all non-course fields without losing ID or history", () => {
  const d = demoData(),
    c = d.classes[0];
  const next = {
    ...c,
    name: "کلاس ویرایش شده",
    notes: "توضیح جدید",
    sessions: c.sessions + 2,
    start: "2026-12-20",
    days: ["شنبه"],
    time: "20:00",
    end: "21:00",
    slots: [{ day: "شنبه", time: "20:00", end: "21:00" }],
  };
  const result = updateClassroom(d, next);
  assert.ok(validData(result));
  assert.deepEqual(result.classes[0], next);
  assert.deepEqual(result.sessions, d.sessions);
  assert.equal(result.classes.length, d.classes.length);
});
test("legacy overlaps do not prevent editing a class name", () => {
  const d = demoData();
  d.classes.push({ ...d.classes[0], id: "legacy-overlap" });
  assert.equal(
    updateClassroom(d, { ...d.classes[0], name: "نام جدید" }).classes[0].name,
    "نام جدید",
  );
});
