import { test } from "node:test";
import assert from "node:assert/strict";
import {
  demoData,
  totals,
  paid,
  today,
  validData,
  parseData,
} from "../src/model";
import {
  createInstallments,
  installmentStatus,
  recordInstallment,
  editStudent,
  deleteRecord,
  nextDue,
} from "../src/records";
import { jalaliToIso, isoToJalali } from "../src/dates";
function fixture() {
  const d = demoData();
  d.transactions = [];
  d.demo = false;
  const s = d.students[0];
  s.nationalId = "1234567890";
  s.plan = "installment";
  s.tuition = 10000000;
  s.due = "2026-12-01";
  s.installments = createInstallments(s.tuition, 3, s.due);
  return { d, s };
}
test("installment plan distributes every toman exactly and posts no income", () => {
  const { d, s } = fixture();
  assert.deepEqual(
    s.installments!.map((i) => i.amount),
    [3333334, 3333333, 3333333],
  );
  assert.equal(totals(d).income, 0);
  assert.equal(paid(d, s.id), 0);
  assert.ok(validData(d));
  assert.equal(nextDue(d, s), s.due);
  assert.deepEqual(parseData(JSON.parse(JSON.stringify(d))), d);
});
test("installments advance by Jalali months and clamp month-end dates", () => {
  const plan = createInstallments(300, 3, jalaliToIso(1403, 6, 31));
  assert.deepEqual(
    plan.map((i) => isoToJalali(i.due)),
    [
      { jy: 1403, jm: 6, jd: 31 },
      { jy: 1403, jm: 7, jd: 30 },
      { jy: 1403, jm: 8, jd: 30 },
    ],
  );
  for (const count of [0, -1, 1.5, 61, NaN])
    assert.throws(() => createInstallments(100, count, "2026-12-01"));
  assert.throws(() => createInstallments(2, 3, "2026-12-01"));
});
test("only paid installments enter income; double payment is rejected", () => {
  const { d, s } = fixture();
  const first = s.installments![0];
  const next = recordInstallment(d, s.id, first.id, today(), "نقدی");
  assert.equal(totals(next).income, first.amount);
  assert.equal(installmentStatus(next, s)[0].remaining, 0);
  assert.equal(nextDue(next, s), s.installments![1].due);
  assert.ok(validData(next));
  assert.throws(() => recordInstallment(next, s.id, first.id, today(), "نقدی"));
  assert.equal(d.transactions.length, 0);
});
test("partial and legacy receipts allocate once, and only the remaining installment is collected", () => {
  const { d, s } = fixture();
  d.transactions.push({
    id: "legacy",
    kind: "income",
    studentId: s.id,
    teacherId: "",
    amount: 1000000,
    date: today(),
    note: "",
    method: "نقدی",
  });
  assert.equal(installmentStatus(d, s)[0].remaining, 2333334);
  const next = recordInstallment(
    d,
    s.id,
    s.installments![0].id,
    today(),
    "نقدی",
  );
  assert.equal(next.transactions[1].amount, 2333334);
  assert.equal(totals(next).income, 3333334);
  assert.equal(installmentStatus(next, s)[1].paid, 0);
});
test("paying a later installment explicitly does not mark an earlier installment paid", () => {
  const { d, s } = fixture();
  const next = recordInstallment(
    d,
    s.id,
    s.installments![2].id,
    today(),
    "نقدی",
  );
  assert.equal(installmentStatus(next, s)[2].remaining, 0);
  assert.equal(installmentStatus(next, s)[0].paid, 0);
});
test("editing contact details preserves agreed tuition and receipts; tuition cannot undercut receipts", () => {
  const { d, s } = fixture();
  const next = recordInstallment(
    d,
    s.id,
    s.installments![0].id,
    today(),
    "نقدی",
  );
  const edited = editStudent(next, {
    ...s,
    name: "نام ویرایش شده",
    phone: "09121111111",
  });
  assert.deepEqual(totals(edited), totals(next));
  assert.deepEqual(edited.transactions, next.transactions);
  assert.throws(() => editStudent(next, { ...s, tuition: 1 }));
});
test("student deletion preserves receipts and attendance while preventing further installment collection", () => {
  const { d, s } = fixture();
  const next = recordInstallment(
    d,
    s.id,
    s.installments![0].id,
    today(),
    "نقدی",
  );
  const deleted = deleteRecord(next, "student", s.id);
  assert.ok(deleted.students[0].deleted);
  assert.equal(totals(deleted).income, totals(next).income);
  assert.deepEqual(deleted.sessions, next.sessions);
  assert.ok(validData(deleted));
  assert.throws(() =>
    recordInstallment(deleted, s.id, s.installments![1].id, today(), "نقدی"),
  );
});
test("teacher linked to classes cannot be deleted; deleting unassigned teacher preserves paid wages", () => {
  const { d } = fixture();
  assert.throws(() => deleteRecord(d, "teacher", d.classes[0].teacherId));
  d.teachers.push({
    id: "free",
    name: "استاد آزاد",
    phone: "",
    specialty: "آزمایشی",
  });
  d.transactions.push({
    id: "wage",
    kind: "teacher",
    studentId: "",
    teacherId: "free",
    amount: 100,
    date: today(),
    method: "نقدی",
    note: "",
  });
  const deleted = deleteRecord(d, "teacher", "free");
  assert.ok(validData(deleted));
  assert.deepEqual(totals(deleted), totals(d));
});
test("backup validation rejects malformed or orphan installment metadata", () => {
  const { d, s } = fixture();
  const broken = structuredClone(d);
  broken.students[0].installments![0].amount++;
  assert.equal(validData(broken), false);
  d.transactions.push({
    id: "orphan",
    kind: "income",
    studentId: s.id,
    teacherId: "",
    amount: 100,
    date: today(),
    method: "نقدی",
    note: "",
    installmentId: "missing",
  });
  assert.equal(validData(d), false);
});
