import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { demoData } from "../src/model";
import { ClassRegister } from "../src/ClassRegister";
import { EnrollmentReceipt } from "../src/EnrollmentReceipt";
test("class register follows provided header, two header rows, notes and twenty student rows", () => {
  const d = demoData();
  const html = renderToStaticMarkup(
    createElement(ClassRegister, { data: d, classId: d.classes[0].id }),
  );
  for (const text of [
    "نام و نام خانوادگی",
    "ملاحظات",
    "نام مدرس",
    "نام آموزشگاه",
    "۱۰ جلسه",
    "۱۵ جلسه",
    "۳۰ جلسه",
  ])
    assert.ok(html.includes(text));
  assert.match(html, /colSpan="15"/i);
  assert.ok((html.match(/<tr>/g) || []).length >= 22);
});
test("enrollment receipt replaces signatures with course start and finish", () => {
  const d = demoData();
  const html = renderToStaticMarkup(
    createElement(EnrollmentReceipt, { data: d, student: d.students[0] }),
  );
  assert.match(html, /تاریخ شروع دوره/);
  assert.match(html, /تاریخ پایان دوره/);
  assert.doesNotMatch(html, /امضای هنرجو|مهر و امضای آموزشگاه/);
});
