import { useEffect, useState } from "react";
import { isTauri, invoke } from "@tauri-apps/api/core";
export const windowsDocuments = () =>
  isTauri() && /Windows/i.test(navigator.userAgent);
export async function prepareDocuments(id: string, name: string, open = false) {
  if (!windowsDocuments()) return;
  const root = await invoke<string | null>("documents_root");
  if (!root) {
    if (open) throw Error("ابتدا مسیر پوشهٔ مدارک را در تنظیمات انتخاب کنید.");
    return;
  }
  return invoke<string>("student_documents", { id, name, open });
}
export function DocumentsSettings() {
  const [path, setPath] = useState(""),
    [message, setMessage] = useState("");
  useEffect(() => {
    if (windowsDocuments())
      void invoke<string | null>("documents_root")
        .then((p) => setPath(p || ""))
        .catch(() => setMessage("مسیر مدارک خوانده نشد."));
  }, []);
  if (!windowsDocuments()) return null;
  return (
    <section className="panel panel-padding">
      <h2>پوشه مدارک هنرجویان</h2>
      <p className="muted">
        مسیر اصلی را انتخاب کنید؛ برای هر ثبت‌نام جدید، پوشه‌ای جدا ساخته
        می‌شود. پوشه‌های قبلی با تغییر مسیر منتقل نمی‌شوند. فایل‌های مدارک فقط
        روی همین کامپیوترند و همراه پشتیبان یا همگام‌سازی آنلاین منتقل نمی‌شوند.
      </p>
      <p dir="ltr">{path || "مسیری انتخاب نشده است"}</p>
      <button
        className="btn secondary"
        onClick={async () => {
          try {
            const { open } = await import("@tauri-apps/plugin-dialog");
            const folder = await open({
              directory: true,
              multiple: false,
              title: "پوشه اصلی مدارک",
            });
            if (typeof folder === "string") {
              await invoke("set_documents_root", { path: folder });
              setPath(folder);
              setMessage("مسیر ذخیره شد.");
            }
          } catch {
            setMessage("مسیر ذخیره نشد؛ دسترسی پوشه را بررسی کنید.");
          }
        }}
      >
        انتخاب مسیر مدارک
      </button>
      <p role="status">{message}</p>
    </section>
  );
}
