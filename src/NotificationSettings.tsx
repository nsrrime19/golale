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
      <h2>یادآوری‌ها</h2>
      <p className="muted">
        ۱۵ دقیقه پیش از کلاس و هر روز ساعت ۹ برای پیگیری‌ها یادآوری دریافت کنید.
        نام هنرجو و مبلغ در اعلان نمایش داده نمی‌شود.
      </p>
      <p className="muted">
        در ویندوز برنامه را باز یا کوچک‌شده نگه دارید. در اندروید، برنامه را
        مرتب باز کنید تا یادآوری‌ها تازه شوند؛ محدودیت باتری ممکن است آن‌ها را
        به تأخیر بیندازد.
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
          {enabled ? "خاموش کردن یادآوری‌ها" : "فعال کردن یادآوری‌ها"}
        </button>
        <button
          className="btn secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              if (!(await notificationPermission(true))) {
                setMessage(
                  "برای دریافت اعلان، اجازهٔ اعلان را در تنظیمات دستگاه فعال کنید.",
                );
                return;
              }
              await showSystemNotification(
                "گلاله",
                "اعلان آزمایشی گلاله؛ یادآوری‌های شما اینجا نمایش داده می‌شوند.",
              );
              setMessage(
                "درخواست اعلان به سیستم تحویل شد. اگر دیده نمی‌شود، در تنظیمات ویندوز ← سیستم ← اعلان‌ها، اعلان‌های Golale و نمایش بنر را روشن و «مزاحم نشوید» را خاموش کنید.",
              );
            } catch {
              setMessage(
                "سیستم درخواست اعلان را نپذیرفت؛ اجازهٔ اعلان برنامه را در تنظیمات دستگاه بررسی کنید.",
              );
            } finally {
              setBusy(false);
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
    </section>
  );
}
