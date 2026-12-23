import { toJalaali } from "jalaali-js";
import { chromium as playwright } from "@playwright/test";
const browser = await playwright.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1100 },
  deviceScaleFactor: 1,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(process.env.TEST_BASE_URL || "http://localhost:5173");
await page
  .getByRole("heading", { name: "یک نگاه، همه‌چیز تحت کنترل" })
  .waitFor();
await page.screenshot({ path: "/tmp/golale-desktop.png", fullPage: true });
// Bottom account/settings controls must remain inside short desktop windows.
for (const viewport of [
  { width: 1280, height: 600 },
  { width: 1024, height: 600 },
  { width: 800, height: 480 },
]) {
  await page.setViewportSize(viewport);
  const account = page.locator(".sidebar .user");
  await account.waitFor({ state: "visible" });
  const bounds = await account.boundingBox();
  if (!bounds || bounds.y < 0 || bounds.y + bounds.height > viewport.height + 1)
    throw Error("Sidebar account clipped at " + JSON.stringify(viewport));
  await page
    .locator(".sidebar nav button")
    .filter({ hasText: "گزارش‌ها" })
    .scrollIntoViewIfNeeded();
  const after = await account.boundingBox();
  if (!after || after.y + after.height > viewport.height + 1)
    throw Error("Account moved offscreen while menu scrolled");
}
await page.setViewportSize({ width: 1440, height: 1100 });
await page
  .getByRole("button", { name: "تنظیمات آموزشگاه", exact: true })
  .click();
for (const removed of [
  "وضعیت نسخه اولیه",
  "شروع کار با اطلاعات واقعی",
  "اطلاعات روی این دستگاه",
  "گلاله؛ همراهِ رشد آموزشگاه شما",
]) {
  if (await page.getByText(removed, { exact: true }).count())
    throw Error("Removed section still rendered: " + removed);
}
await page.getByRole("heading", { name: "حساب و همگام‌سازی" }).waitFor();
await page.getByRole("button", { name: "ورود به حساب", exact: true }).waitFor();
await page
  .getByRole("button", { name: "دانلود پشتیبان", exact: true })
  .waitFor();
for (const text of [
  "ساخت حساب",
  "SQLite",
  "شناسه حساب برای تأیید دسترسی",
  "آخرین ۲۰",
]) {
  if (await page.locator("main").getByText(text, { exact: false }).count())
    throw Error("Technical or setup text remains: " + text);
}
await page
  .getByRole("button", { name: "ارسال اعلان آزمایشی", exact: true })
  .waitFor();
await page.getByText("پیش از تعویض دستگاه", { exact: false }).waitFor();
if (await page.locator(".heading-actions").count())
  throw Error("Unrelated actions in settings");
await page.getByRole("button", { name: "خانه آموزشگاه", exact: true }).click();

for (const [label, target] of [
  ["هنرجویان آموزشگاه", "هنرجویان"],
  ["کلاس‌های امروز", "کلاس‌ها و برنامه‌ها"],
  ["استادهای آموزشگاه", "استادها"],
  ["جلسات ثبت‌شده امروز", "حضور و غیاب"],
]) {
  await page
    .getByRole("button", { name: "مشاهده " + label, exact: true })
    .click();
  await page.getByRole("heading", { name: target, exact: true }).waitFor();
  await page.getByRole("button", { name: "نمای امن", exact: true }).click();
}
await page
  .locator(".sidebar nav button")
  .filter({ hasText: "هنرجویان" })
  .click();
await page.getByRole("button", { name: "افزودن هنرجو", exact: true }).click();
await page.locator('[name="name"]').fill("هنرجوی آزمایشی");
await page.locator('[name="nationalId"]').fill("1234567890");
await page.locator('[name="phone"]').fill("09121234567");
await page.locator('[name="courseId"]').selectOption("c1");
await page.locator('[name="classId"]').selectOption("cl1");
const chooseDate = async (name, iso) => {
  const [gy, gm, gd] = iso.split("-").map(Number);
  const { jy, jm } = toJalaali(gy, gm, gd);
  const field = page.locator(`[name="${name}"]`).locator("..");
  await field.getByRole("button", { name: /باز کردن تقویم/ }).click();
  const picker = field.getByRole("dialog");
  await picker
    .getByRole("combobox", { name: "سال شمسی" })
    .selectOption(String(jy));
  await picker
    .getByRole("combobox", { name: "ماه شمسی" })
    .selectOption(String(jm));
  const label = new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "UTC",
  }).format(new Date(iso + "T12:00:00Z"));
  await picker.getByRole("button", { name: label, exact: true }).click();
};
await page.locator('[name="fatherName"]').fill("پدر نمونه");
await page.locator('[name="notes"]').fill("توضیحات هنرجوی آزمایشی");
await page
  .locator('[name="documentsNotes"]')
  .fill("عکس پرسنلی هنوز تحویل نشده");
await page.locator('[name="documentsReceived"]').check();
await page.locator('[name="plan"]').selectOption("cash");
if (!(await page.locator('[name="installments"]').isDisabled()))
  throw Error("Cash plan installment controls enabled");
await page.locator('[name="plan"]').selectOption("installment");
if (
  (await page
    .locator('[name="plan"]')
    .evaluate((el) => getComputedStyle(el).appearance)) !== "auto"
)
  throw Error("Dropdown indicator missing");
await chooseDate("due", "2026-12-15");
await page.getByRole("button", { name: "ثبت و ذخیره" }).click();
await page
  .getByRole("heading", { name: "رسید ثبت‌نام هنرجو", exact: true })
  .waitFor();
await page
  .locator(".enrollment-receipt")
  .getByText("پدر نمونه", { exact: true })
  .waitFor();
const registrationReceipt = page.locator(".enrollment-receipt");
if (await registrationReceipt.getByText(/شهریه اصلی|شهریه نهایی|تخفیف/).count())
  throw Error("Extra financial fields remain on receipt");
if (
  (await registrationReceipt.locator(".manual-file-number").textContent()) !==
  ""
)
  throw Error("File number space is not blank");
await registrationReceipt
  .getByText("پرداختی هنرجو", { exact: false })
  .waitFor();
await page.getByRole("button", { name: "بستن پنجره", exact: true }).click();
await page.getByText("هنرجوی آزمایشی", { exact: true }).waitFor();
await page.reload();
await page
  .locator(".sidebar nav button")
  .filter({ hasText: "هنرجویان" })
  .click();
await page.getByText("هنرجوی آزمایشی", { exact: true }).click();
await page.getByRole("button", { name: "ثبت پرداخت جدید" }).click();
await page.locator('[name="amount"]').fill("1000000");
await page.locator('[name="note"]').fill("شماره پیگیری آزمایشی ۱۲۳۴");
await page.getByRole("button", { name: "ثبت و ذخیره" }).click();
await page
  .locator(".sidebar nav button")
  .filter({ hasText: "امور مالی" })
  .click();
const downloadEvent = page.waitForEvent("download");
await page.getByRole("button", { name: "خروجی اکسل", exact: true }).click();
const file = await downloadEvent;
await file.saveAs("/tmp/golale-test.xlsx");
await page
  .locator(".sidebar nav button")
  .filter({ hasText: "حضور و غیاب" })
  .click();
await page.locator(".attendance-controls select").selectOption("cl1");
for (const row of await page
  .locator("tbody tr")
  .filter({ has: page.getByRole("button", { name: "حاضر", exact: true }) })
  .all())
  await row.getByRole("button", { name: "حاضر", exact: true }).click();
await page.getByRole("button", { name: "ذخیره حضور و غیاب" }).click();
await page
  .getByText("حضور و غیاب این جلسه ذخیره شد", { exact: true })
  .waitFor();
await page
  .locator(".sidebar nav button")
  .filter({ hasText: "استادها" })
  .click();
await page
  .getByRole("button", { name: "مشاهده پرونده و دوره‌های استاد", exact: true })
  .first()
  .click();
await page.getByRole("heading", { name: "دوره‌ها و پیشرفت جلسات" }).waitFor();
await page.getByRole("button", { name: "بستن پنجره" }).click();
await page
  .locator(".sidebar nav button")
  .filter({ hasText: "کلاس‌ها و برنامه‌ها" })
  .click();
await page.getByRole("button", { name: "کلاس جدید", exact: true }).click();
await page.locator('[name="name"]').fill("کلاس سه‌روزه آزمایشی");
await page.locator('[name="courseId"]').selectOption("c1");
await page.locator('[name="teacherId"]').selectOption("t1");
for (const day of ["شنبه", "دوشنبه", "چهارشنبه"])
  await page.getByRole("checkbox", { name: day, exact: true }).check();
if (await page.locator('[name="slot-time-1"]').count())
  throw Error("Unselected weekday has time input");
for (const index of [0, 2, 4]) {
  await page.locator(`[name="slot-time-${index}"]`).fill("18:00");
  await page.locator(`[name="slot-end-${index}"]`).fill("19:00");
}
await page.locator('[name="slot-time-2"]').fill("20:00");
await page.locator('[name="slot-end-2"]').fill("21:00");
if (await page.locator('[name="time"]').count())
  throw Error("Redundant general time field");
await chooseDate("start", "2026-12-15");
await page.locator('[name="sessions"]').fill("20");
await page.getByRole("button", { name: "ثبت و ذخیره" }).click();
await page.getByRole("heading", { name: "کلاس سه‌روزه آزمایشی" }).waitFor();
await page
  .locator(".sidebar nav button")
  .filter({ hasText: "خانه آموزشگاه" })
  .click();
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: "/tmp/golale-mobile.png", fullPage: true });
if (
  await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
)
  throw Error("Mobile horizontal overflow");
await page.getByRole("button", { name: "باز کردن منو" }).click();
const mobileAccount = await page.locator(".sidebar .user").boundingBox();
if (!mobileAccount || mobileAccount.y + mobileAccount.height > 844)
  throw Error("Mobile account clipped");

await page
  .locator(".sidebar nav button")
  .filter({ hasText: "رشته‌ها و دوره‌ها" })
  .click();
await page.getByRole("button", { name: "رشته جدید", exact: true }).click();
await page.locator('[name="name"]').fill("رشته تست");
await page.locator('[name="sessions"]').fill("10");
await page.locator('[name="cash"]').fill("2000000");
await page.locator('[name="installment"]').fill("3000000");
await page.getByRole("button", { name: "ثبت و ذخیره" }).click();
await page.getByRole("heading", { name: "رشته تست" }).waitFor();
// Exercise the same cancelable event sent by Android's back dispatcher.
const pressAndroidBack = () =>
  page.evaluate(() =>
    window.dispatchEvent(new Event("golale:back", { cancelable: true })),
  );
await page.getByRole("button", { name: "رشته جدید", exact: true }).click();
page.once("dialog", (dialog) => dialog.dismiss());
await pressAndroidBack();
await page.locator(".modal").waitFor({ state: "visible" });
page.once("dialog", (dialog) => dialog.accept());
await pressAndroidBack();
await page.locator(".modal").waitFor({ state: "hidden" });
await page.getByRole("button", { name: "باز کردن منو" }).click();
await pressAndroidBack();
await page.locator(".sidebar-shade").waitFor({ state: "hidden" });
await pressAndroidBack();
await page
  .getByRole("heading", { name: "یک نگاه، همه‌چیز تحت کنترل" })
  .waitFor();
if (!(await pressAndroidBack()))
  throw Error("Home should yield back to Android background action");
// CRUD and per-installment receipts: tuition promises must not become income.
await page.setViewportSize({ width: 1440, height: 1100 });
const navigate = async (text) =>
  page.locator(".sidebar nav button").filter({ hasText: text }).click();
const snapshot = () =>
  page.evaluate(() => JSON.parse(localStorage.getItem("golale-v1")));
const income = (d) =>
  d.transactions.reduce(
    (n, t) =>
      n +
      (t.kind === "income"
        ? t.amount
        : t.kind === "reversal" &&
            d.transactions.find((x) => x.id === t.reverses)?.kind === "income"
          ? -t.amount
          : 0),
    0,
  );
await navigate("هنرجویان");
await page.getByText("هنرجوی آزمایشی", { exact: true }).click();
await page
  .locator(".student-notes")
  .getByText("توضیحات هنرجوی آزمایشی", { exact: true })
  .waitFor();
await page
  .locator(".student-notes")
  .getByText("عکس پرسنلی هنوز تحویل نشده", { exact: true })
  .waitFor();
await page
  .locator(".student-payment-entry")
  .getByText("شماره پیگیری آزمایشی ۱۲۳۴", { exact: false })
  .waitFor();
const beforeInstallment = await snapshot();
const testStudent = beforeInstallment.students.find(
  (s) => s.name === "هنرجوی آزمایشی",
);
if (!testStudent.installments || testStudent.installments.length !== 3)
  throw Error("Missing installment plan");
await page.getByRole("button", { name: "پرداخت قسط ۲", exact: true }).click();
await page
  .getByRole("button", { name: "تأیید دریافت قسط", exact: true })
  .click();
await page
  .getByRole("button", { name: "ویرایش اطلاعات هنرجو", exact: true })
  .waitFor();
const afterInstallment = await snapshot();
if (
  income(afterInstallment) - income(beforeInstallment) !==
  testStudent.installments[1].amount
)
  throw Error("Installment did not post exact receipt");
if (
  await page.getByRole("button", { name: "پرداخت قسط ۲", exact: true }).count()
)
  throw Error("Paid installment can be collected twice");
await page
  .getByRole("button", { name: "ویرایش اطلاعات هنرجو", exact: true })
  .click();
await page.locator('.modal [name="name"]').fill("هنرجوی ویرایش شده");
await page.locator('.modal [name="phone"]').fill("09123334444");
await page.getByRole("button", { name: "ذخیره تغییرات", exact: true }).click();
await page
  .getByRole("heading", { name: "هنرجوی ویرایش شده", exact: true })
  .waitFor();
await page.getByRole("button", { name: "حذف هنرجو", exact: true }).click();
await page.locator('.modal [name="reason"]').fill("انصراف آزمایشی هنرجو");
await page
  .getByRole("button", {
    name: "تأیید لغو ثبت‌نام و ثبت کسر مبلغ",
    exact: true,
  })
  .click();
await page.locator(".modal").waitFor({ state: "hidden" });
const afterCancellation = await snapshot();
if (
  income(afterCancellation) !==
  income(afterInstallment) - (1000000 + testStudent.installments[1].amount)
)
  throw Error("Cancellation did not reverse exact student receipts");
if (
  !afterCancellation.transactions.some(
    (t) => t.kind === "reversal" && t.note.includes("انصراف آزمایشی"),
  )
)
  throw Error("Cancellation reason missing from ledger");
if (await page.getByText("هنرجوی ویرایش شده", { exact: true }).count())
  throw Error("Deleted student still listed");
await page
  .getByRole("button", { name: "تنظیمات آموزشگاه", exact: true })
  .click();
await page
  .getByRole("button", { name: "پرونده‌های حذف‌شده و بازگردانی" })
  .click();
await page
  .getByRole("button", { name: "بازگرداندن پرونده", exact: true })
  .click();
await page
  .locator(".price-row")
  .filter({ hasText: "هنرجوی ویرایش شده" })
  .waitFor({ state: "hidden" });
await page.locator(".modal-header button").click();
await navigate("استادها");
await page.getByRole("button", { name: "استاد جدید", exact: true }).click();
await page.locator('.modal [name="name"]').fill("استاد مدیریت آزمایشی");
await page.locator('.modal [name="specialty"]').fill("طراحی");
await page.getByRole("button", { name: "ثبت و ذخیره", exact: true }).click();
await page
  .locator(".teacher-card")
  .filter({ hasText: "استاد مدیریت آزمایشی" })
  .getByRole("button", { name: "مشاهده پرونده و دوره‌های استاد", exact: true })
  .click();
await page
  .getByRole("button", { name: "ویرایش اطلاعات استاد", exact: true })
  .click();
await page.locator('.modal [name="name"]').fill("استاد ویرایش شده");
await page.locator('.modal [name="address"]').fill("نشانی آزمایشی");
await page.getByRole("button", { name: "ذخیره تغییرات", exact: true }).click();
await page
  .locator(".modal")
  .getByRole("heading", { name: "استاد ویرایش شده", exact: true })
  .waitFor();
page.once("dialog", (d) => d.accept());
await page.getByRole("button", { name: "حذف استاد", exact: true }).click();
await page.locator(".modal").waitFor({ state: "hidden" });
if (
  await page
    .getByRole("heading", { name: "استاد ویرایش شده", exact: true })
    .count()
)
  throw Error("Deleted teacher still listed");
await page.reload();
await navigate("هنرجویان");
await page.getByText("هنرجوی ویرایش شده", { exact: true }).waitFor();
if (income(await snapshot()) !== income(afterCancellation))
  throw Error("Receipts and reversal did not survive reload");
await navigate("امور مالی");
await page
  .getByRole("heading", { name: "صندوق روزانه و ماهانه", exact: true })
  .waitFor();
await page.getByRole("button", { name: "صندوق ماهانه", exact: true }).click();
await navigate("تقویم آموزشگاه");
await page
  .getByRole("textbox", { name: "عنوان تعطیلی", exact: true })
  .fill("تعطیلی آزمایشی");
await page.getByRole("button", { name: "ثبت تعطیلی", exact: true }).click();
await page.getByRole("button", { name: "حذف تعطیلی", exact: true }).waitFor();
await page.reload();
await navigate("تقویم آموزشگاه");
await page.getByRole("button", { name: "حذف تعطیلی", exact: true }).waitFor();
await page.getByRole("button", { name: "حذف تعطیلی", exact: true }).click();
await navigate("کلاس‌ها و برنامه‌ها");
const classCard = page
  .locator(".class-card")
  .filter({ hasText: "کلاس سه‌روزه آزمایشی" });
await classCard
  .getByRole("button", { name: "ویرایش برنامه کلاس", exact: true })
  .click();
await page.locator('.modal [name="notes"]').fill("توضیحات قابل ویرایش کلاس");
await page.locator('.modal [name="name"]').fill("کلاس اصلاح شده");
await page.locator('.modal [name="sessions"]').fill("25");
await page.locator('.modal [name="slot-time-2"]').fill("20:15");
await page.locator('.modal [name="slot-end-2"]').fill("21:15");
await page.locator('.modal [name="teacherId"]').selectOption("");
await page.getByRole("button", { name: "ثبت و ذخیره", exact: true }).click();
await page.getByText("توضیحات قابل ویرایش کلاس", { exact: true }).waitFor();
await page.reload();
await navigate("کلاس‌ها و برنامه‌ها");
const edited = page
  .locator(".class-card")
  .filter({ hasText: "کلاس اصلاح شده" });
await edited
  .getByRole("button", { name: "ویرایش برنامه کلاس", exact: true })
  .click();
if ((await page.locator('.modal [name="sessions"]').inputValue()) !== "25")
  throw Error("Class edit not persisted");
if (
  (await page.locator('.modal [name="slot-time-2"]').inputValue()) !== "20:15"
)
  throw Error("Edited weekday time not persisted");
await page.getByRole("button", { name: "بستن پنجره", exact: true }).click();

await navigate("کلاس‌ها و برنامه‌ها");
await page.getByRole("button", { name: "نمای لیستی", exact: true }).click();
await page.locator(".catalog-list").waitFor();
await page.getByRole("button", { name: "نمای کارتی", exact: true }).click();
await navigate("هنرجویان");
await page.getByRole("button", { name: "افزودن هنرجو", exact: true }).click();
if (await page.getByText("ثبت‌نام از پروندهٔ قبلی", { exact: true }).count())
  throw Error("Old enrollment selector remains in general form");
await page.locator('.modal [name="issuancePlace"]').fill("تهران");
if ((await page.locator('.modal [name="birthDate"]').count()) !== 1)
  throw Error("Birth date field missing");
await page.getByRole("button", { name: "بستن پنجره", exact: true }).click();
await page.getByRole("button", { name: "ثبت‌نام موقت", exact: true }).click();
await page.locator('.modal [name="name"]').fill("هنرجوی موقت آزمایشی");
await page.locator('.modal [name="deposit"]').fill("500000");
const beforeTemporary = income(await snapshot());
await page
  .getByRole("button", { name: "ذخیره ثبت‌نام موقت و بیعانه", exact: true })
  .click();
await page.getByText("هنرجوی موقت آزمایشی", { exact: true }).click();
await page
  .getByRole("button", { name: "تکمیل ثبت‌نام موقت", exact: true })
  .click();
await page.locator('.modal [name="nationalId"]').fill("1231231231");
await page.locator('.modal [name="phone"]').fill("09121112222");
await page.locator(".modal select").first().selectOption("c1");
await page.getByRole("button", { name: "ذخیره تغییرات", exact: true }).click();
await page
  .getByRole("button", { name: "ویرایش اطلاعات هنرجو", exact: true })
  .waitFor();
if (income(await snapshot()) !== beforeTemporary + 500000)
  throw Error("Temporary deposit lost or counted twice");
await page.getByRole("button", { name: "بستن پنجره", exact: true }).click();
await navigate("رشته‌ها و دوره‌ها");
await page
  .getByText("افزودن هنرجوی موجود به دوره", { exact: true })
  .first()
  .click();
await page.getByRole("button", { name: "نمای لیستی", exact: true }).waitFor();
if (errors.length) throw Error(errors.join("\n"));
console.log(
  "PASS: desktop/mobile, registration, persistence, payment, attendance, course creation, Excel download, no runtime errors",
);
await browser.close();
