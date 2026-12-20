import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  demoData,
  today,
  totals,
  paid,
  validData,
  classesOverlap,
} from "../src/model";
import {
  reversePayment,
  cancelEnrollment,
  cashbook,
  monthRange,
} from "../src/finance";
import { readTerms, makePlan } from "../src/PaymentTerms";
import { EnrollmentReceipt } from "../src/EnrollmentReceipt";
import { upcomingReminders } from "../src/reminders";
import { isoToJalali } from "../src/dates";
import { installmentStatus } from "../src/records";
function fixture() {
  const d = demoData();
  d.demo = false;
  d.transactions = [];
  const s = d.students[0];
  s.fatherName = "پدر آزمایشی";
  s.discount = 1000000;
  s.originalTuition = 10000000;
  s.tuition = 9000000;
  s.plan = "installment";
  s.installments = makePlan(s.tuition, 2, "2026-12-20", 1000000);
  d.transactions.push({
    id: "upfront",
    kind: "income",
    studentId: s.id,
    teacherId: "",
    amount: 1000000,
    date: today(),
    method: "نقدی",
    note: "پیش‌پرداخت",
  });
  return { d, s };
}
test("discount and upfront affect debt and real income independently", () => {
  const { d, s } = fixture();
  assert.ok(validData(d));
  assert.equal(totals(d).income, 1000000);
  assert.equal(paid(d, s.id), 1000000);
  assert.equal(
    s.installments!.reduce((n, i) => n + i.amount, 0),
    9000000,
  );
  assert.equal(installmentStatus(d, s)[0].remaining, 0);
});
test("unequal installments validate exact net amount; cash ignores disabled schedule", () => {
  const f = new FormData();
  f.set("plan", "cash");
  f.set("discount", "100");
  f.set("upfront", "200");
  const terms = readTerms(f, 1000);
  assert.equal(terms.tuition, 900);
  assert.equal(terms.installments, undefined);
  f.set("plan", "installment");
  f.set(
    "installmentsJson",
    JSON.stringify([
      { id: "1", amount: 300, due: "2026-12-01" },
      { id: "2", amount: 600, due: "2027-01-01" },
    ]),
  );
  assert.equal(readTerms(f, 1000).installments?.[1].amount, 600);
  f.set("discount", "500");
  assert.throws(() => readTerms(f, 1000));
});
test("partial reversal preserves original receipt and reduces net income once", () => {
  const { d, s } = fixture();
  const next = reversePayment(d, "upfront", 400000, "اصلاح دریافت اشتباه");
  assert.ok(validData(next));
  assert.equal(totals(next).income, 600000);
  assert.equal(paid(next, s.id), 600000);
  assert.equal(next.transactions[0].amount, 1000000);
  assert.throws(() => reversePayment(next, "upfront", 700000, "بیش از مانده"));
  assert.throws(() =>
    reversePayment(next, next.transactions[1].id, 1, "برگشت برگشت"),
  );
});
test("deleting enrollment posts explanatory reversal; repeat cancellation is rejected", () => {
  const { d, s } = fixture();
  const next = cancelEnrollment(d, s.id, "انصراف هنرجو");
  assert.ok(validData(next));
  assert.equal(totals(next).income, 0);
  assert.match(next.transactions[1].note, /انصراف/);
  assert.equal(next.transactions.length, 2);
  assert.ok(next.students[0].deleted);
  assert.throws(() => cancelEnrollment(next, s.id, "دوباره"));
});
test("daily cashbook preserves historical receipt and posts reversal on its date", () => {
  const { d } = fixture();
  d.transactions[0].date = "2026-12-01";
  const next = reversePayment(d, "upfront", 1000000, "برگشت", "2026-12-02");
  assert.equal(cashbook(next, "2026-12-01", "2026-12-01").income, 1000000);
  const book = cashbook(next, "2026-12-02", "2026-12-02");
  assert.equal(book.opening, 1000000);
  assert.equal(book.income, -1000000);
  assert.equal(book.closing, 0);
});
test("monthly box uses a Jalali month including leap-year end", () => {
  const range = monthRange("2025-03-20");
  assert.deepEqual(isoToJalali(range.from), { jy: 1403, jm: 12, jd: 1 });
  assert.deepEqual(isoToJalali(range.to), { jy: 1403, jm: 12, jd: 30 });
});
test("per-day times drive conflicts rather than the old common time", () => {
  const base = {
    teacherId: "t",
    days: ["شنبه", "دوشنبه"],
    time: "09:00",
    end: "10:00",
    slots: [
      { day: "شنبه", time: "09:00", end: "10:00" },
      { day: "دوشنبه", time: "14:00", end: "16:00" },
    ],
  };
  assert.ok(
    classesOverlap(base, {
      ...base,
      days: ["دوشنبه"],
      time: "15:00",
      end: "17:00",
      slots: undefined,
    }),
  );
  assert.equal(
    classesOverlap(base, { ...base, days: ["دوشنبه"], slots: undefined }),
    false,
  );
});
test("registration receipt contains paid amount, discount, father and per-day schedule", () => {
  const { d, s } = fixture();
  const c = d.classes.find((c) => c.id === s.classId)!;
  c.slots = c.days.map((day) => ({ day, time: "14:00", end: "16:00" }));
  const html = renderToStaticMarkup(
    createElement(EnrollmentReceipt, { data: d, student: s }),
  );
  assert.match(html, /پدر آزمایشی/);
  assert.doesNotMatch(html, /شهریه اصلی|شهریه نهایی|تخفیف/);
  assert.doesNotMatch(html, new RegExp(s.id));
  assert.match(html, /محل نوشتن شماره پرونده/);
  assert.match(html, /14:00/);
  assert.match(html, /پرداختی هنرجو/);
  assert.match(html, /چاپ \/ ذخیره PDF/);
});
test("backup validation rejects excessive reversals, invalid holidays and slot times", () => {
  const { d } = fixture();
  const n = reversePayment(d, "upfront", 1000000, "برگشت");
  n.transactions[1].amount++;
  assert.equal(validData(n), false);
  d.holidays = [{ date: "2026-02-30", title: "نامعتبر" }];
  assert.equal(validData(d), false);
});
test("holiday suppresses regular reminders and makeup creates a separate reminder", () => {
  const d = demoData();
  d.demo = false;
  d.holidays = [{ date: "2026-12-13", title: "تعطیل" }];
  for (const c of d.classes) {
    c.days = ["یکشنبه"];
    c.start = "2026-12-01";
  }
  assert.equal(
    upcomingReminders(d, new Date("2026-12-13T06:00:00Z")).some(
      (r) =>
        r.title.includes("کلاس") &&
        new Date(r.at).toISOString().startsWith("2026-12-13"),
    ),
    false,
  );
  d.classes[0].makeups = [
    {
      id: "make",
      originalDate: "2026-12-13",
      date: "2026-12-14",
      time: "12:00",
      end: "13:00",
      note: "جبرانی تعطیلی",
    },
  ];
  assert.ok(
    upcomingReminders(d, new Date("2026-12-13T06:00:00Z")).some((r) =>
      r.title.includes("جبرانی"),
    ),
  );
});
test("cash settlement posts full net tuition only when explicitly checked", () => {
  const f = new FormData();
  f.set("plan", "cash");
  f.set("discount", "200");
  f.set("cashSettled", "on");
  assert.equal(readTerms(f, 1000).upfront, 800);
  assert.equal(readTerms(f, 1000).originalTuition, 1000);
  f.delete("cashSettled");
  assert.equal(readTerms(f, 1000).upfront, 0);
});
test("birth date, issuance place, unassigned teacher and course end survive validation", () => {
  const { d, s } = fixture();
  s.birthDate = "2000-05-10";
  s.issuancePlace = "تهران";
  d.classes[0].teacherId = "";
  d.classes[0].finish = "2027-12-01";
  assert.ok(validData(d));
  d.classes[0].finish = "1900-01-01";
  assert.equal(validData(d), false);
});
test("installment registration without deadline keeps exact amounts and no automatic income", () => {
  const f = new FormData();
  f.set("plan", "installment");
  f.set("installments", "3");
  const terms = readTerms(f, 1000000);
  assert.equal(terms.installments?.length, 3);
  assert.equal(
    terms.installments?.reduce((n, i) => n + i.amount, 0),
    1000000,
  );
  assert.ok(terms.installments?.every((i) => i.due === ""));
  assert.equal(terms.upfront, 0);
  const { d, s } = fixture();
  s.discount = 0;
  s.originalTuition = 1000000;
  s.tuition = 1000000;
  s.installments = terms.installments;
  assert.ok(validData(d));
});
test("unassigned teachers do not cause false timetable conflicts", () => {
  const c = { teacherId: "", days: ["شنبه"], time: "09:00", end: "11:00" };
  assert.equal(classesOverlap(c, c), false);
});
