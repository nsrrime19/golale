import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Dashboard } from "../src/Dashboard";
import { demoData, emptyData, num } from "../src/model";

test("overview renders educational information without financial amounts or payment status", () => {
  const data = demoData();
  data.students[0].tuition = 987654321;
  data.transactions[0].amount = 876543210;
  const html = renderToStaticMarkup(
    createElement(Dashboard, { data, go: () => {} }),
  );
  assert.ok(html.includes("کلاس‌های امروز"));
  assert.ok(html.includes("آخرین ثبت‌نام‌ها"));
  for (const text of [
    "تومان",
    "مجموع دریافتی",
    "خالص موجودی",
    "پرداخت‌شده",
    "تسویه شده",
    "اقساطی",
    num(987654321),
    num(876543210),
    "987654321",
    "876543210",
  ])
    assert.equal(html.includes(text), false, `financial data leaked: ${text}`);
});
test("overview handles an empty academy without displaying financial placeholders", () => {
  const html = renderToStaticMarkup(
    createElement(Dashboard, { data: emptyData(), go: () => {} }),
  );
  assert.ok(html.includes("هنوز هنرجویی ثبت نشده است"));
  assert.ok(html.includes("امروز کلاسی ندارید"));
  assert.equal(html.includes("تومان"), false);
});
