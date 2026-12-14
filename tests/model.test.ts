import { test } from "node:test";
import assert from "node:assert/strict";
import {
  demoData,
  emptyData,
  totals,
  paid,
  balance,
  validData,
  dateFa,
  today,
} from "../src/model.ts";
test("sample and empty databases have valid, consistent references", () => {
  assert.equal(validData(demoData()), true);
  assert.equal(validData(emptyData()), true);
});
test("real receipts, not promised tuition, contribute to available balance", () => {
  const d = demoData();
  const t = totals(d);
  const receipts = d.transactions
    .filter((t) => t.kind === "income")
    .reduce((n, t) => n + t.amount, 0);
  assert.equal(t.income, receipts);
  assert.equal(t.net, t.income - t.teacher - t.expense);
  assert.equal(
    t.debt,
    d.students.reduce((n, s) => n + balance(d, s), 0),
  );
});
test("recording payment reduces debt and increases receipts equally", () => {
  const d = demoData(),
    s = d.students.find((s) => balance(d, s) > 0)!;
  const before = totals(d),
    previous = paid(d, s.id);
  d.transactions.push({
    id: "test",
    kind: "income",
    studentId: s.id,
    teacherId: "",
    date: today(),
    amount: 100000,
    note: "",
    method: "نقدی",
  });
  assert.equal(totals(d).income, before.income + 100000);
  assert.equal(totals(d).debt, before.debt - 100000);
  assert.equal(paid(d, s.id), previous + 100000);
});
test("agreed tuition remains unchanged when course prices change", () => {
  const d = demoData(),
    s = d.students[0],
    old = s.tuition;
  d.courses[0].cash *= 2;
  assert.equal(s.tuition, old);
});
test("backup rejects malformed, duplicate, negative and orphan records", () => {
  for (const x of [null, {}, [], { ...emptyData(), students: [null] }])
    assert.equal(validData(x), false);
  const d = demoData();
  d.transactions[0].amount = -1;
  assert.equal(validData(d), false);
  d.transactions[0].amount = 1;
  d.students[0].courseId = "missing";
  assert.equal(validData(d), false);
  const dup = demoData();
  dup.courses.push(dup.courses[0]);
  assert.equal(validData(dup), false);
});
test("ISO persistence dates and Persian display dates", () => {
  assert.match(today(), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(dateFa(""), "—");
  assert.ok(dateFa("2026-12-13").includes("۱۴۰۵"));
});
