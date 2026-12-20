import { test } from "node:test";
import assert from "node:assert/strict";
import { demoData, validData, paid, totals } from "../src/model";
import { createTemporary } from "../src/EnrollmentOptions";
import { editStudent } from "../src/records";
test("name and deposit alone create a valid provisional record and exactly one receipt", () => {
  const d = demoData();
  const next = createTemporary(d, "هنرجوی موقت", 400000);
  const s = next.students.at(-1)!;
  assert.ok(validData(next));
  assert.ok(s.provisional);
  assert.equal(s.courseId, "");
  assert.equal(paid(next, s.id), 400000);
  assert.equal(totals(next).income, totals(d).income + 400000);
});
test("completing provisional identity preserves record ID and paid deposit", () => {
  const d = createTemporary(demoData(), "موقت", 400000);
  const s = d.students.at(-1)!;
  const next = editStudent(d, {
    ...s,
    provisional: false,
    nationalId: "1234567890",
    phone: "09121112222",
    courseId: d.courses[0].id,
    tuition: d.courses[0].cash,
  });
  assert.ok(validData(next));
  assert.equal(paid(next, s.id), 400000);
  assert.deepEqual(next.transactions, d.transactions);
});
test("invalid temporary deposit or future receipt is rejected", () => {
  assert.throws(() => createTemporary(demoData(), "نام", -1));
  assert.throws(() => createTemporary(demoData(), "نام", 1, "", "2999-01-01"));
  assert.throws(() => createTemporary(demoData(), "نام", 1, "", "2026-02-30"));
});
