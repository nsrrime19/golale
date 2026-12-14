import { useState } from "react";
import { Cloud, ShieldCheck } from "lucide-react";
import { cloud } from "./client";
import type { CloudSync } from "./useCloudSync";
export function CloudPanel({ sync }: { sync: CloudSync }) {
  const [message, setMessage] = useState(""),
    [working, setWorking] = useState(false),
    [signup, setSignup] = useState(false);
  return (
    <section className="panel panel-padding cloud-panel">
      <span className="large-icon blue">
        <Cloud />
      </span>
      <h2>ذخیره آنلاین و بازیابی روی دستگاه دیگر</h2>
      <p className="muted">
        ذخیره محلی همیشه برقرار است. پس از ورود و تأیید مالک، هنگام باز بودن
        برنامه تغییرها به‌صورت خودکار بررسی می‌شوند. تغییر هم‌زمان دو دستگاه
        بدون انتخاب شما بازنویسی نمی‌شود. برای امنیت، ورود پس از بستن کامل
        برنامه دوباره لازم است.
      </p>
      <p className="cloud-status" role="status">
        <ShieldCheck size={17} />
        {sync.status}
      </p>
      {sync.user ? (
        <>
          <div className="account-info">
            <b dir="ltr">{sync.user.email}</b>
            <span>شناسه حساب برای تأیید دسترسی:</span>
            <code>{sync.user.id}</code>
          </div>
          <div className="settings-buttons">
            <button
              className="btn primary"
              disabled={sync.busy}
              onClick={() => void sync.sync()}
            >
              بررسی و همگام‌سازی
            </button>
            <button
              className="btn secondary"
              disabled={sync.busy}
              onClick={() => void sync.disconnect()}
            >
              خروج از حساب آنلاین
            </button>
          </div>
          {sync.choice && (
            <div className="cloud-choice">
              <p>
                نسخه‌ها به‌صورت خودکار ادغام نمی‌شوند. قبل از دریافت، پشتیبان
                محلی ذخیره می‌شود؛ پیش از ارسال، نسخه قبلی در سرور نگهداری
                می‌شود.
              </p>
              <div className="settings-buttons">
                <button
                  className="btn primary"
                  disabled={sync.busy}
                  onClick={() => void sync.sync("download")}
                >
                  دریافت نسخه آنلاین روی این دستگاه
                </button>
                <button
                  className="btn secondary"
                  disabled={sync.busy}
                  onClick={() => void sync.sync("upload")}
                >
                  ارسال نسخه محلی با تأیید من
                </button>
              </div>
            </div>
          )}
          {sync.lastSync && (
            <p className="muted">
              آخرین انتقال موفق:{" "}
              {new Intl.DateTimeFormat("fa-IR", {
                dateStyle: "short",
                timeStyle: "short",
              }).format(new Date(sync.lastSync))}
            </p>
          )}
        </>
      ) : (
        <>
          <form
            className="cloud-login"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const f = new FormData(form);
              setWorking(true);
              setMessage("");
              try {
                const credentials = {
                  email: String(f.get("email")).trim(),
                  password: String(f.get("password")),
                };
                const { error } = signup
                  ? await cloud.auth.signUp(credentials)
                  : await cloud.auth.signInWithPassword(credentials);
                if (error) throw error;
                form.reset();
                if (signup)
                  setMessage(
                    "حساب ایجاد شد؛ ایمیل را تأیید کنید و وارد شوید. تا تأیید دسترسی مالک، هیچ اطلاعاتی قابل انتقال نیست.",
                  );
              } catch {
                setMessage(
                  signup
                    ? "ساخت حساب انجام نشد؛ ایمیل، رمز و اتصال را بررسی کنید."
                    : "ورود انجام نشد؛ ایمیل، رمز، تأیید ایمیل و اتصال اینترنت را بررسی کنید.",
                );
              } finally {
                setWorking(false);
              }
            }}
          >
            <label className="field">
              <span>ایمیل حساب شخصی شما</span>
              <input
                name="email"
                dir="ltr"
                type="email"
                required
                autoComplete="username"
              />
            </label>
            <label className="field">
              <span>رمز حساب آنلاین (در گفتگو ارسال نکنید)</span>
              <input
                name="password"
                dir="ltr"
                type="password"
                minLength={signup ? 12 : 1}
                required
                autoComplete={signup ? "new-password" : "current-password"}
              />
            </label>
            <button className="btn primary" disabled={working}>
              {working
                ? "در حال ارتباط…"
                : signup
                  ? "ساخت حساب و درخواست تأیید"
                  : "ورود امن"}
            </button>
            <button
              type="button"
              className="text-btn"
              onClick={() => {
                setSignup(!signup);
                setMessage("");
              }}
            >
              {signup ? "حساب دارم؛ ورود" : "حساب ندارم؛ ساخت حساب شخصی"}
            </button>
          </form>
          <p className="muted">
            ساخت حساب به‌تنهایی مجوز دسترسی نمی‌دهد. پس از تأیید ایمیل، شناسه
            حساب را برای فعال‌سازی مالک معرفی کنید. رمز عبور یا کد تأیید را به
            کسی ندهید.
          </p>
        </>
      )}
      {message && (
        <p role="status" className="form-note">
          {message}
        </p>
      )}
      <p className="muted">
        این نسخه آخرین ۲۰ ذخیره موفق را در سرور نگه می‌دارد؛ نگهداری فایل
        پشتیبان مستقل همچنان ضروری است. وضعیت تأییدنشده یا قطع اینترنت یعنی
        انتقال آنلاین تضمین نشده است.
      </p>
    </section>
  );
}
