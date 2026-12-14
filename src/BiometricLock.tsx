import { useEffect, useRef, useState, type ReactNode } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { Fingerprint, ShieldCheck } from "lucide-react";

const key = "golale-device-lock-v1";
const lockNow = "golale:lock";
export const androidBiometrics = () =>
  isTauri() && /Android/i.test(navigator.userAgent);
const enabled = () => localStorage.getItem(key) === "enabled";
// Shared guard: Android may pause the activity while its own credential UI is open.
let prompting = false;
async function authenticate() {
  if (prompting) throw new Error("Authentication already in progress");
  prompting = true;
  try {
    const { authenticate } = await import("@tauri-apps/plugin-biometric");
    await authenticate(
      "برای دسترسی به اطلاعات آموزشگاه هویت خود را تأیید کنید.",
      {
        title: "باز کردن گلاله",
        subtitle: "اثر انگشت یا قفل صفحهٔ همین گوشی",
        allowDeviceCredential: true,
        confirmationRequired: true,
      },
    );
  } finally {
    prompting = false;
  }
}

export function BiometricGate({ children }: { children: ReactNode }) {
  const supported = androidBiometrics();
  const [locked, setLocked] = useState(() => supported && enabled());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const inFlight = useRef(false);
  useEffect(() => {
    if (!supported) return;
    const lock = () => {
      if (!prompting && enabled()) setLocked(true);
    };
    const visibility = () => {
      if (document.visibilityState === "hidden") lock();
    };
    const back = (event: Event) => {
      // Yield to Android's background action, without navigating the hidden app.
      if (locked) event.stopImmediatePropagation();
    };
    window.addEventListener("golale:back", back, true);
    window.addEventListener("golale:pause", lock);
    window.addEventListener(lockNow, lock);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("golale:back", back, true);
      window.removeEventListener("golale:pause", lock);
      window.removeEventListener(lockNow, lock);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [supported, locked]);
  return (
    <>
      <div
        style={{ display: locked ? "none" : "contents" }}
        aria-hidden={locked}
      >
        {children}
      </div>
      {locked && (
        <main className="boot-screen biometric-screen">
          <Fingerprint size={56} aria-hidden="true" />
          <h1>گلاله قفل است</h1>
          <p>با اثر انگشت یا رمز قفل صفحهٔ گوشی وارد شوید.</p>
          <button
            className="btn primary"
            disabled={busy}
            onClick={async () => {
              if (inFlight.current) return;
              inFlight.current = true;
              setBusy(true);
              setMessage("");
              try {
                await authenticate();
                setLocked(false);
              } catch {
                setMessage(
                  "تأیید انجام نشد. دوباره تلاش کنید؛ در پنجرهٔ اندروید می‌توانید از رمز قفل صفحه استفاده کنید.",
                );
              } finally {
                inFlight.current = false;
                setBusy(false);
              }
            }}
          >
            {busy ? "در انتظار تأیید…" : "باز کردن با اثر انگشت / رمز دستگاه"}
          </button>
          <p role="status">{message}</p>
          <small>این قفل محلی است و شما را به حساب آنلاین وارد نمی‌کند.</small>
        </main>
      )}
    </>
  );
}

export function BiometricSettings() {
  const supported = androidBiometrics();
  const [active, setActive] = useState(() => supported && enabled());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  if (!supported) return null;
  return (
    <section className="panel panel-padding">
      <span className="large-icon">
        <Fingerprint />
      </span>
      <h2>قفل ورود با اثر انگشت</h2>
      <p className="muted">
        پس از فعال‌سازی، با هر بار باز کردن برنامه یا بازگشت از پس‌زمینه، تأیید
        اندروید لازم است. رمز یا الگوی قفل صفحه راه جایگزین شماست. فقط قفل صفحهٔ
        گوشی خودتان را در اختیار افراد مجاز بگذارید.
      </p>
      <p>
        <ShieldCheck size={17} />{" "}
        {active ? "قفل دستگاه فعال است" : "قفل دستگاه غیرفعال است"}
      </p>
      <div className="settings-buttons">
        <button
          className="btn primary"
          disabled={busy}
          onClick={async () => {
            if (prompting) return;
            setBusy(true);
            setMessage("");
            try {
              if (!active) {
                const { checkStatus } =
                  await import("@tauri-apps/plugin-biometric");
                if (!(await checkStatus()).isAvailable) {
                  setMessage(
                    "ابتدا در تنظیمات امنیت گوشی، قفل صفحه و اثر انگشت را ثبت کنید؛ سپس دوباره تلاش کنید.",
                  );
                  return;
                }
              }
              await authenticate();
              if (active) localStorage.removeItem(key);
              else localStorage.setItem(key, "enabled");
              setActive(!active);
              setMessage(
                active
                  ? "قفل غیرفعال شد."
                  : "قفل فعال شد؛ اثر انگشت در خود اندروید بررسی می‌شود.",
              );
            } catch {
              setMessage(
                "تأیید یا ذخیرهٔ تنظیم انجام نشد؛ وضعیت قفل تغییر نکرد.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy
            ? "در حال بررسی…"
            : active
              ? "غیرفعال کردن قفل با تأیید هویت"
              : "فعال کردن قفل با اثر انگشت"}
        </button>
        {active && (
          <button
            className="btn secondary"
            disabled={busy}
            onClick={() => window.dispatchEvent(new Event(lockNow))}
          >
            قفل کردن اکنون
          </button>
        )}
      </div>
      <p role="status">{message}</p>
      <small className="muted">
        این قابلیت قفل رابط برنامه است، نه رمزگذاری دیتابیس یا ورود خودکار
        Supabase. پاک کردن دادهٔ برنامه اطلاعات محلی و تنظیم قفل را حذف می‌کند؛
        پشتیبان مستقل داشته باشید.
      </small>
    </section>
  );
}
