import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { type Data } from "./model";
import { upcomingReminders } from "./reminders";
import {
  notificationPermission,
  showSystemNotification,
  scheduleAndroid,
  cancelAndroidReminders,
} from "./platform/notifications";
const key = "golale-notifications-v1";
export function NotificationSettings({
  data,
  visible,
}: {
  data: Data;
  visible: boolean;
}) {
  const [enabled, setEnabled] = useState(() => {
      try {
        return localStorage.getItem(key) === "on";
      } catch {
        return false;
      }
    }),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const latest = useRef(data);
  latest.current = data;
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let polling = false;
    const tick = async () => {
      if (polling || !active) return;
      polling = true;
      try {
        if (!(await notificationPermission())) {
          if (active)
            setMessage(
              "اجازه اعلان در سیستم خاموش است؛ برای فعال‌سازی دوباره اقدام کنید.",
            );
          return;
        }
        const now = Date.now();
        const reminders = upcomingReminders(latest.current);
        const delivered: Record<string, number> = JSON.parse(
          localStorage.getItem("golale-delivered-reminders") || "{}",
        );
        for (const [id, at] of Object.entries(delivered))
          if (now - at > 14 * 86400000) delete delivered[id];
        for (const r of reminders) {
          if (!active) break;
          if (
            r.at <= now &&
            !delivered[r.id] &&
            (now - r.at <= 60000 || r.title.includes("پیگیری"))
          ) {
            await showSystemNotification(r.title, r.body, r.id);
            delivered[r.id] = now;
          }
        }
        localStorage.setItem(
          "golale-delivered-reminders",
          JSON.stringify(delivered),
        );
      } catch {
        if (active)
          setMessage(
            "ارسال اعلان انجام نشد؛ مجوز اعلان و تنظیمات سیستم را بررسی کنید.",
          );
      } finally {
        polling = false;
      }
    };
    void tick();
    const timer = setInterval(() => void tick(), 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [enabled]);
  useEffect(() => {
    if (!enabled) return;
    queue.current = queue.current
      .catch(() => {})
      .then(() => scheduleAndroid(upcomingReminders(data)))
      .catch(() =>
        setMessage(
          "زمان‌بندی اندروید انجام نشد؛ مجوز و تنظیمات باتری را بررسی کنید.",
        ),
      );
  }, [data, enabled]);
  return (
    <section className="panel panel-padding" hidden={!visible}>
      <span className="large-icon orange">
        <Bell />
      </span>
      <h2>اعلان سیستمی و یادآوری</h2>
      <p className="muted">
        یادآوری ۱۵ دقیقه پیش از کلاس و پیگیری روزانه در ساعت ۹ به وقت تهران.
        برای حفظ حریم خصوصی، نام هنرجو و مبلغ در اعلان نمایش داده نمی‌شود.
      </p>
      <div className="settings-buttons">
        <button
          className="btn primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              if (enabled) {
                setEnabled(false);
                localStorage.setItem(key, "off");
                await queue.current;
                await cancelAndroidReminders();
                setMessage("اعلان‌های خودکار خاموش شد");
              } else {
                if (!(await notificationPermission(true))) {
                  setMessage(
                    "اجازه اعلان داده نشد؛ از تنظیمات سیستم اجازه بدهید.",
                  );
                  return;
                }
                localStorage.setItem(key, "on");
                setEnabled(true);
                setMessage("اعلان‌ها فعال شد");
              }
            } catch {
              setMessage("تغییر تنظیم اعلان انجام نشد");
            } finally {
              setBusy(false);
            }
          }}
        >
          {enabled ? "خاموش کردن یادآوری‌ها" : "اجازه و فعال‌سازی اعلان‌ها"}
        </button>
        <button
          className="btn secondary"
          disabled={busy}
          onClick={async () => {
            try {
              if (!(await notificationPermission(true))) {
                setMessage("اجازه اعلان لازم است");
                return;
              }
              await showSystemNotification(
                "گلاله",
                "این یک اعلان آزمایشی است؛ هیچ اطلاعات مالی در اعلان نمایش داده نمی‌شود.",
              );
              setMessage(
                "درخواست اعلان آزمایشی ارسال شد؛ مرکز اعلان سیستم را بررسی کنید.",
              );
            } catch {
              setMessage("ارسال اعلان آزمایشی انجام نشد");
            }
          }}
        >
          ارسال اعلان آزمایشی
        </button>
      </div>
      {message && (
        <p role="status" className="form-note">
          {message}
        </p>
      )}
      <p className="muted">
        ویندوز: یادآوری هنگام باز یا کوچک‌شده بودن برنامه کار می‌کند؛ پس از بستن
        کامل برنامه اجرا نمی‌شود. اندروید: زمان‌بندی تا ۷ روز آینده به سیستم
        سپرده می‌شود و با بازکردن برنامه تازه می‌شود؛ خاموشی اجباری، محدودیت
        باتری و تنظیمات سیستم ممکن است مانع یا باعث تأخیر شوند. اعلان نسخه وب به
        باز بودن صفحه و اجازه مرورگر وابسته است. داده‌های نمایشی یادآوری خودکار
        ندارند.
      </p>
    </section>
  );
}
