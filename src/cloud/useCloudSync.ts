import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { cloud } from "./client";
import {
  decodeRemote,
  fingerprint,
  loadMeta,
  saveMeta,
  syncDecision,
  syncMetaKey,
  type RemoteSnapshot,
} from "./sync";
import { type Data, today } from "../model";
import { saveFile, confirmAction } from "../platform/files";
export function useCloudSync(
  data: Data,
  apply: (data: Data, expectedHash: string) => Promise<void>,
) {
  const [user, setUser] = useState<User | null>(null),
    [status, setStatus] = useState("برای ذخیره آنلاین وارد شوید"),
    [busy, setBusy] = useState(false),
    [choice, setChoice] = useState(false),
    [lastSync, setLastSync] = useState("");
  const live = useRef({ data, apply });
  live.current = { data, apply };
  const currentUser = useRef(user);
  currentUser.current = user;
  const lock = useRef(false),
    authEpoch = useRef(0);
  useEffect(() => {
    const {
      data: { subscription },
    } = cloud.auth.onAuthStateChange((_event, session) => {
      authEpoch.current++;
      setUser(session?.user ?? null);
      setChoice(false);
      if (!session) setStatus("ذخیره آنلاین قطع است؛ اطلاعات محلی باقی است");
    });
    return () => subscription.unsubscribe();
  }, []);
  const sync = useCallback(
    async (mode: "auto" | "upload" | "download" = "auto") => {
      const account = currentUser.current;
      if (!account || lock.current) return;
      lock.current = true;
      setBusy(true);
      const epoch = authEpoch.current;
      const ensureAccount = () => {
        if (
          authEpoch.current !== epoch ||
          currentUser.current?.id !== account.id
        )
          throw new Error("ACCOUNT_CHANGED");
      };
      try {
        setStatus("در حال بررسی نسخه آنلاین…");
        const local = live.current.data;
        const hash = await fingerprint(local);
        const { data: result, error } = await cloud.rpc("read_academy");
        ensureAccount();
        if (error) throw error;
        const remote = decodeRemote(result);
        const meta = loadMeta();
        const plan = syncDecision(
          hash,
          meta,
          remote?.revision ?? null,
          account.id,
        );
        if (
          mode === "auto" &&
          (plan === "choose" || plan === "first-upload" || plan === "conflict")
        ) {
          setChoice(true);
          setStatus(
            plan === "conflict"
              ? "تغییر هم‌زمان تشخیص داده شد؛ انتخاب نسخه لازم است"
              : remote
                ? "نسخه آنلاین موجود است؛ برای اتصال این دستگاه انتخاب کنید"
                : "برای اولین ذخیره آنلاین، ارسال اطلاعات را تأیید کنید",
          );
          return;
        }
        if (mode === "auto" && plan === "unchanged") {
          setChoice(false);
          setStatus("نسخه محلی و آنلاین هماهنگ‌اند");
          return;
        }
        const download =
          mode === "download" || (mode === "auto" && plan === "download");
        if (download) {
          if (!remote) {
            setStatus("هنوز نسخه‌ای آنلاین ذخیره نشده است");
            return;
          }
          if (mode === "download") {
            if (
              !(await confirmAction(
                "نسخه آنلاین جایگزین اطلاعات محلی شود؟ ابتدا فایل پشتیبان محلی ذخیره می‌شود.",
              ))
            )
              return;
            if (
              !(await saveFile(
                new Blob([JSON.stringify(local, null, 2)], {
                  type: "application/json",
                }),
                `golale-before-cloud-${today()}.json`,
              ))
            )
              return;
          }
          ensureAccount();
          await live.current.apply(remote.payload, hash);
          ensureAccount();
          saveMeta({
            userId: account.id,
            revision: remote.revision,
            hash: await fingerprint(remote.payload),
          });
        } else {
          if (local.demo) {
            setChoice(true);
            setStatus(
              "ارسال داده نمایشی مجاز نیست؛ از اطلاعات واقعی خودتان شروع کنید یا نسخه آنلاین را دریافت کنید",
            );
            return;
          }
          if (meta && meta.userId !== account.id) {
            setChoice(true);
            setStatus(
              "داده محلی به حساب دیگری متصل است؛ برای جلوگیری از انتقال اشتباه فقط بازیابی آنلاین مجاز است",
            );
            return;
          }
          if (
            mode === "upload" &&
            !(await confirmAction(
              "اطلاعات فعلی این دستگاه به نسخه آنلاین تبدیل شود؟ نسخه پیشین در تاریخچه آنلاین نگهداری می‌شود.",
            ))
          )
            return;
          ensureAccount();
          const { data: written, error: writeError } = await cloud.rpc(
            "write_academy",
            { expected_revision: remote?.revision ?? 0, data_payload: local },
          );
          ensureAccount();
          if (writeError) throw writeError;
          if (!written || !Number.isSafeInteger(written.revision))
            throw new Error("Invalid server revision");
          saveMeta({ userId: account.id, revision: written.revision, hash });
        }
        setChoice(false);
        setLastSync(new Date().toISOString());
        setStatus("ذخیره آنلاین انجام شد");
      } catch (e) {
        const code = (e as { code?: string }).code;
        if ((e as Error).message === "ACCOUNT_CHANGED") return;
        if (code === "42501") {
          setStatus(
            "این حساب هنوز مجوز مالک آموزشگاه ندارد؛ دسترسی باید تأیید شود",
          );
          setChoice(false);
        } else if (code === "40001") {
          setStatus(
            "نسخه آنلاین هم‌زمان تغییر کرد؛ بدون بازنویسی متوقف شد. دوباره بررسی کنید",
          );
          setChoice(true);
        } else {
          setStatus(
            "ارتباط یا ذخیره آنلاین انجام نشد؛ اطلاعات محلی حفظ شده و دوباره تلاش می‌شود",
          );
        }
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    [],
  );
  useEffect(() => {
    if (!user) return;
    void sync();
    const timer = setInterval(() => void sync(), 60000);
    const online = () => void sync();
    window.addEventListener("online", online);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", online);
    };
  }, [user, sync]);
  useEffect(() => {
    if (!user) return;
    const timeout = setTimeout(() => void sync(), 1500);
    return () => clearTimeout(timeout);
  }, [data, user, sync]);
  async function disconnect() {
    const previous = currentUser.current;
    authEpoch.current++;
    currentUser.current = null;
    const { error } = await cloud.auth.signOut({ scope: "local" });
    if (error) {
      currentUser.current = previous;
      setStatus("خروج آنلاین انجام نشد؛ برای قطع کامل نشست برنامه را ببندید");
      return false;
    }
    setUser(null);
    setChoice(false);
    setStatus("اتصال آنلاین قطع شد؛ اطلاعات محلی باقی است");
    return true;
  }
  async function resetBinding() {
    if (!(await disconnect())) return false;
    localStorage.removeItem(syncMetaKey);
    return true;
  }

  return {
    user,
    status,
    busy,
    choice,
    lastSync,
    sync,
    disconnect,
    resetBinding,
  };
}
export type CloudSync = ReturnType<typeof useCloudSync>;
