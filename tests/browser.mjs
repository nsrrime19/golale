import { chromium as playwright } from "@playwright/test";
const browser = await playwright.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1100 },
  deviceScaleFactor: 1,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
await page
  .getByRole("heading", { name: "یک نگاه، همه‌چیز تحت کنترل" })
  .waitFor();
await page.screenshot({ path: "/tmp/golale-desktop.png", fullPage: true });
await page.getByRole("button", { name: "هنرجویان", exact: true }).click();
await page.getByRole("button", { name: "افزودن هنرجو", exact: true }).click();
await page.locator('[name="name"]').fill("هنرجوی آزمایشی");
await page.locator('[name="nationalId"]').fill("1234567890");
await page.locator('[name="phone"]').fill("09121234567");
await page.locator('[name="courseId"]').selectOption("c1");
await page.locator('[name="classId"]').selectOption("cl1");
await page.locator('[name="due"]').fill("2026-12-15");
await page.getByRole("button", { name: "ثبت و ذخیره" }).click();
await page.getByText("هنرجوی آزمایشی", { exact: true }).waitFor();
await page.reload();
await page.getByRole("button", { name: "هنرجویان", exact: true }).click();
await page.getByText("هنرجوی آزمایشی", { exact: true }).click();
await page.getByRole("button", { name: "ثبت پرداخت جدید" }).click();
await page.locator('[name="amount"]').fill("1000000");
await page.getByRole("button", { name: "ثبت و ذخیره" }).click();
await page.getByRole("button", { name: "امور مالی", exact: true }).click();
const downloadEvent = page.waitForEvent("download");
await page.getByRole("button", { name: "خروجی اکسل", exact: true }).click();
const file = await downloadEvent;
await file.saveAs("/tmp/golale-test.xlsx");
await page.getByRole("button", { name: "حضور و غیاب", exact: true }).click();
await page.locator(".attendance-controls select").selectOption("cl1");
for (const row of await page.locator("tbody tr").all())
  await row.getByRole("button", { name: "حاضر", exact: true }).click();
await page.getByRole("button", { name: "ذخیره حضور و غیاب" }).click();
await page
  .getByText("حضور و غیاب این جلسه ذخیره شد", { exact: true })
  .waitFor();
await page.getByRole("button", { name: "نمای کلی", exact: true }).click();
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: "/tmp/golale-mobile.png", fullPage: true });
if (
  await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
)
  throw Error("Mobile horizontal overflow");
await page.getByRole("button", { name: "باز کردن منو" }).click();
await page
  .getByRole("button", { name: "رشته‌ها و دوره‌ها", exact: true })
  .click();
await page.getByRole("button", { name: "رشته جدید", exact: true }).click();
await page.locator('[name="name"]').fill("رشته تست");
await page.locator('[name="sessions"]').fill("10");
await page.locator('[name="cash"]').fill("2000000");
await page.locator('[name="installment"]').fill("3000000");
await page.getByRole("button", { name: "ثبت و ذخیره" }).click();
await page.getByRole("heading", { name: "رشته تست" }).waitFor();
if (errors.length) throw Error(errors.join("\n"));
console.log(
  "PASS: desktop/mobile, registration, persistence, payment, attendance, course creation, Excel download, no runtime errors",
);
await browser.close();
