import { nextDue } from "./records";
import { type Data, balance, weekdays, classSlot } from "./model";
import { classProgress } from "./teacherProgress";
export type Reminder = { id: number; at: number; title: string; body: string };
export function reminderId(key: string): number {
  let hash = 2166136261;
  for (const c of key) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return 100000000 + ((hash >>> 0) % 1900000000);
}
export function upcomingReminders(data: Data, now = new Date()): Reminder[] {
  if (data.demo) return [];
  const date = now.toLocaleDateString("en-CA", { timeZone: "Asia/Tehran" });
  const reminders: Reminder[] = [];
  for (let offset = 0; offset < 7; offset++) {
    const day = new Date(date + "T12:00:00Z");
    day.setUTCDate(day.getUTCDate() + offset);
    const iso = day.toISOString().slice(0, 10);
    const weekday = weekdays[(day.getUTCDay() + 1) % 7];
    for (const c of data.classes) {
      if (
        c.start > iso ||
        (c.finish && c.finish < iso) ||
        !c.days.includes(weekday) ||
        data.holidays?.some((h) => h.date === iso) ||
        c.makeups?.some((m) => m.originalDate === iso) ||
        classProgress(data, c, iso).status === "completed"
      )
        continue;
      const at =
        new Date(`${iso}T${classSlot(c, weekday).time}:00+03:30`).getTime() -
        15 * 60000;
      if (at >= new Date(date + "T00:00:00+03:30").getTime())
        reminders.push({
          id: reminderId(`class:${c.id}:${iso}`),
          at,
          title: "گلاله · یادآوری کلاس",
          body: "تا شروع یکی از کلاس‌ها ۱۵ دقیقه باقی است. برنامه آموزشگاه را بررسی کنید.",
        });
    }
    if (!data.holidays?.some((h) => h.date === iso))
      for (const c of data.classes)
        for (const m of c.makeups || [])
          if (m.date === iso)
            reminders.push({
              id: reminderId(`makeup:${m.id}`),
              at: new Date(`${iso}T${m.time}:00+03:30`).getTime() - 15 * 60000,
              title: "گلاله · جلسه جبرانی",
              body: "تا شروع جلسهٔ جبرانی ۱۵ دقیقه باقی است؛ برنامهٔ کلاس را بررسی کنید.",
            });
    if (
      data.students.some(
        (s) =>
          !s.deleted &&
          nextDue(data, s) &&
          nextDue(data, s) <= iso &&
          balance(data, s) > 0,
      )
    )
      reminders.push({
        id: reminderId("followup:" + iso),
        at: new Date(iso + "T09:00:00+03:30").getTime(),
        title: "گلاله · پیگیری روزانه",
        body: "مواردی برای بررسی در آموزشگاه دارید. جزئیات را داخل برنامه ببینید.",
      });
  }
  return reminders.sort((a, b) => a.at - b.at);
}
