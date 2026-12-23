import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { demoData, validData, parseData } from "../src/model";
import { StudentNotes, StudentPaymentEntry } from "../src/StudentNotes";
test("student and document notes remain distinct and survive snapshots", () => {
  const d = demoData();
  d.students[0].notes = "پیگیری هنرجو\nخط دوم";
  d.students[0].documentsNotes = "عکس تحویل نشده";
  assert.ok(validData(d));
  const restored = parseData(JSON.parse(JSON.stringify(d)));
  const html = renderToStaticMarkup(
    createElement(StudentNotes, { student: restored.students[0] }),
  );
  assert.match(html, /پیگیری هنرجو/);
  assert.match(html, /خط دوم/);
  assert.match(html, /عکس تحویل نشده/);
});
test("payment note and reversal reason are visible in student history", () => {
  const t = {
    id: "t",
    kind: "income" as const,
    studentId: "s",
    teacherId: "",
    amount: 120,
    date: "2026-12-01",
    method: "کارت",
    note: "شماره پیگیری ۱۲۳",
  };
  assert.match(
    renderToStaticMarkup(
      createElement(StudentPaymentEntry, { transaction: t }),
    ),
    /شماره پیگیری ۱۲۳/,
  );
  assert.match(
    renderToStaticMarkup(
      createElement(StudentPaymentEntry, {
        transaction: { ...t, kind: "reversal", note: "دریافت تکراری" },
      }),
    ),
    /دریافت تکراری/,
  );
});
test("older notes remain readable without new document metadata", () => {
  const d = demoData();
  assert.ok(validData(d));
  const html = renderToStaticMarkup(
    createElement(StudentNotes, {
      student: {
        ...d.students[0],
        notes: "یادداشت قدیمی",
        documentsNotes: undefined,
      },
    }),
  );
  assert.match(html, /یادداشت قدیمی/);
  assert.match(html, /توضیحی برای مدارک ثبت نشده/);
});
