import { useState } from "react";
import { Cloud, ShieldCheck } from "lucide-react";
import { cloud } from "./client";
import type { CloudSync } from "./useCloudSync";

export function CloudPanel({ sync }: { sync: CloudSync }) {
  const [message, setMessage] = useState("");
  const [working, setWorking] = useState(false);
  return (
    <section className="panel panel-padding cloud-panel">
      <span className="large-icon blue">
        <Cloud />
      </span>
      <h2>حساب و همگام‌سازی</h2>
      <p className="muted">
        با حساب خود روی گوشی و ویندوز به اطلاعات آموزشگاه دسترسی داشته باشید.
        برای انتقال تغییرات، اینترنت و ورود به حساب لازم است؛ ثبت اطلاعات روی
        همین دستگاه بدون اینترنت هم انجام می‌شود.
      </p>
      <p className="cloud-status" role="status">
        <ShieldCheck size={17} />
        {sync.status}
      </p>
      {sync.user ? (
        <>
          <div className="account-info">
            <b dir="ltr">{sync.user.email}</b>
          </div>
          <div className="settings-buttons">
            <button
              className="btn primary"
              disabled={sync.busy}
              onClick={() => void sync.sync()}
            >
              همگام‌سازی
            </button>
            <button
              className="btn secondary"
              disabled={sync.busy}
              onClick={() => void sync.disconnect()}
            >
              خروج از حساب
            </button>
          </div>
          {sync.choice && (
            <div className="cloud-choice">
              <p>
                نسخهٔ موردنظر را انتخاب کنید؛ اطلاعات فعلی ممکن است جایگزین شود.
              </p>
              <div className="settings-buttons">
                <button
                  className="btn primary"
                  disabled={sync.busy}
                  onClick={() => void sync.sync("download")}
                >
                  دریافت اطلاعات آنلاین
                </button>
                <button
                  className="btn secondary"
                  disabled={sync.busy}
                  onClick={() => void sync.sync("upload")}
                >
                  ارسال اطلاعات این دستگاه
                </button>
              </div>
            </div>
          )}
          {sync.lastSync && (
            <p className="muted">
              آخرین همگام‌سازی:{" "}
              {new Intl.DateTimeFormat("fa-IR", {
                dateStyle: "short",
                timeStyle: "short",
              }).format(new Date(sync.lastSync))}
            </p>
          )}
        </>
      ) : (
        <form
          className="cloud-login"
          onSubmit={async (e) => {
            e.preventDefault();
            if (working) return;
            const form = e.currentTarget;
            const fields = new FormData(form);
            setWorking(true);
            setMessage("");
            try {
              const { error } = await cloud.auth.signInWithPassword({
                email: String(fields.get("email")).trim(),
                password: String(fields.get("password")),
              });
              if (error) throw error;
              form.reset();
            } catch {
              setMessage(
                "ورود انجام نشد؛ ایمیل، رمز و اتصال اینترنت را بررسی کنید.",
              );
            } finally {
              setWorking(false);
            }
          }}
        >
          <p className="muted" style={{ gridColumn: "1 / -1" }}>
            پس از بستن کامل برنامه، برای اتصال آنلاین دوباره وارد شوید.
          </p>
          <label className="field">
            <span>ایمیل</span>
            <input
              name="email"
              dir="ltr"
              type="email"
              required
              autoComplete="username"
            />
          </label>
          <label className="field">
            <span>رمز عبور</span>
            <input
              name="password"
              dir="ltr"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
          <button className="btn primary" disabled={working}>
            {working ? "در حال ورود…" : "ورود به حساب"}
          </button>
        </form>
      )}
      {message && (
        <p role="status" className="form-note">
          {message}
        </p>
      )}
    </section>
  );
}
