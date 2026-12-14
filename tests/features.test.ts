import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { jalaliToIso, isoToJalali } from "../src/dates";
import { classProgress, teacherClasses } from "../src/teacherProgress";
import { upcomingReminders } from "../src/reminders";
import { demoData, today } from "../src/model";
import { Dashboard } from "../src/Dashboard";
import {
  canonical,
  fingerprint,
  syncDecision,
  decodeRemote,
} from "../src/cloud/sync";
test("Persian date conversion handles Nowruz, leap day and inclusive ISO ranges", () => {
  assert.equal(jalaliToIso(1403, 1, 1), "2024-03-20");
  assert.equal(jalaliToIso(1403, 12, 30), "2025-03-20");
  assert.throws(() => jalaliToIso(1404, 12, 30));
  assert.deepEqual(isoToJalali("2024-03-20"), { jy: 1403, jm: 1, jd: 1 });
  const from = jalaliToIso(1403, 1, 1),
    to = jalaliToIso(1403, 1, 31);
  assert.equal(
    ["2024-03-19", from, to, "2024-04-20"].filter((d) => d >= from && d <= to)
      .length,
    2,
  );
});
test("teacher progress uses distinct nonfuture recorded sessions, not scheduled weeks", () => {
  const data = demoData(),
    c = data.classes[0];
  c.start = "2026-01-01";
  c.sessions = 2;
  data.sessions = [
    { id: "a", classId: c.id, date: "2026-01-01", marks: {} },
    { id: "b", classId: c.id, date: "2026-01-01", marks: {} },
    { id: "c", classId: c.id, date: "2026-02-01", marks: {} },
  ];
  assert.deepEqual(classProgress(data, c, "2026-01-10"), {
    completed: 1,
    remaining: 1,
    status: "active",
    percent: 50,
  });
  assert.equal(classProgress(data, c, "2026-02-02").status, "completed");
  assert.equal(classProgress(data, c, "2025-12-01").status, "upcoming");
  assert.equal(teacherClasses(data, "t2", "2026-01-10").length, 1);
});
test("dashboard statistics expose four keyboard-accessible navigation buttons", () => {
  const html = renderToStaticMarkup(
    createElement(Dashboard, { data: demoData(), go: () => {} }),
  );
  assert.equal((html.match(/class="stat stat-link"/g) || []).length, 4);
  for (const label of [
    "مشاهده هنرجویان آموزشگاه",
    "مشاهده کلاس‌های امروز",
    "مشاهده استادهای آموزشگاه",
    "مشاهده جلسات ثبت‌شده امروز",
  ])
    assert.ok(html.includes(label));
});
test("reminders respect all weekdays, Tehran times and never expose student or financial details", () => {
  const data = demoData();
  assert.equal(upcomingReminders(data).length, 0);
  data.demo = false;
  data.classes[0].days = ["شنبه", "دوشنبه", "چهارشنبه"];
  data.classes[0].time = "09:00";
  data.classes[0].start = "2026-01-01";
  const reminders = upcomingReminders(data, new Date("2026-12-12T00:00:00Z"));
  const saturday = reminders.find(
    (r) => r.at === new Date("2026-12-12T08:45:00+03:30").getTime(),
  );
  assert.ok(saturday);
  assert.equal(new Set(reminders.map((r) => r.id)).size, reminders.length);
  const text = JSON.stringify(reminders);
  assert.ok(!text.includes("تومان"));
  assert.ok(!text.includes(data.students[0].name));
});
test("sync requires explicit first connection and never auto-overwrites concurrent changes", () => {
  const meta = { userId: "owner", revision: 5, hash: "base" };
  assert.equal(syncDecision("local", null, null, "owner"), "first-upload");
  assert.equal(syncDecision("local", null, 6, "owner"), "choose");
  assert.equal(syncDecision("base", meta, 5, "owner"), "unchanged");
  assert.equal(syncDecision("changed", meta, 5, "owner"), "publish");
  assert.equal(syncDecision("base", meta, 6, "owner"), "download");
  assert.equal(syncDecision("changed", meta, 6, "owner"), "conflict");
  assert.equal(syncDecision("changed", meta, 4, "owner"), "conflict");
  assert.equal(syncDecision("base", meta, null, "owner"), "conflict");
  assert.equal(syncDecision("base", meta, 5, "other"), "choose");
});
test("cloud fingerprints ignore object-key ordering but preserve data and array changes", async () => {
  assert.equal(canonical({ b: 2, a: 1 }), canonical({ a: 1, b: 2 }));
  assert.notEqual(canonical([1, 2]), canonical([2, 1]));
  const data = demoData(),
    reordered = JSON.parse(JSON.stringify(data));
  reordered.students[0] = Object.fromEntries(
    Object.entries(reordered.students[0]).reverse(),
  );
  assert.equal(await fingerprint(data), await fingerprint(reordered));
  reordered.students[0].name += "!";
  assert.notEqual(await fingerprint(data), await fingerprint(reordered));
  assert.throws(() =>
    decodeRemote({ revision: -1, payload: data, updated_at: today() }),
  );
  assert.throws(() =>
    decodeRemote({ revision: 1, payload: {}, updated_at: today() }),
  );
  assert.ok(decodeRemote({ revision: 1, payload: data, updated_at: today() }));
});
