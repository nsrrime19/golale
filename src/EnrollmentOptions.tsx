import { useState } from "react";
import { type Data, type Student, uid, today } from "./model";
import { PaymentTerms, readTerms } from "./PaymentTerms";
import { PersianDateInput } from "./PersianDateInput";
export function createTemporary(
  d: Data,
  name: string,
  deposit: number,
  courseId = "",
  date = today(),
): Data {
  const course = d.courses.find((c) => c.id === courseId);
  if (
    !name.trim() ||
    !Number.isSafeInteger(deposit) ||
    deposit < 0 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date + "T12:00:00Z")) ||
    new Date(date + "T12:00:00Z").toISOString().slice(0, 10) !== date ||
    date > today() ||
    (courseId && !course)
  )
    throw Error("نام، بیعانه و تاریخ دریافت را بررسی کنید.");
  const id = uid();
  const s: Student = {
    id,
    name: name.trim(),
    provisional: true,
    nationalId: "",
    phone: "",
    courseId,
    classId: "",
    plan: "cash",
    tuition: Math.max(course?.installment || 0, deposit),
    joined: today(),
    due: "",
    notes: "",
  };
  return {
    ...d,
    students: [...d.students, s],
    transactions: deposit
      ? [
          ...d.transactions,
          {
            id: uid(),
            kind: "income",
            studentId: id,
            teacherId: "",
            amount: deposit,
            date,
            method: "بیعانه",
            note: "بیعانه ثبت‌نام موقت",
          },
        ]
      : d.transactions,
  };
}
export function TemporaryEnrollment({
  data,
  save,
}: {
  data: Data;
  save: (d: Data) => Promise<boolean>;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        try {
          await save(
            createTemporary(
              data,
              String(f.get("name") || ""),
              Number(f.get("deposit")),
              String(f.get("courseId") || ""),
              String(f.get("date") || ""),
            ),
          );
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="form-note">
        فعلاً نام و بیعانه کافی است. بعداً با «تکمیل ثبت‌نام» همین پرونده را قطعی
        کنید؛ پرداخت قبلی حفظ می‌شود.
      </p>
      <div className="form-grid">
        <label className="field">
          نام و نام خانوادگی
          <input name="name" required />
        </label>
        <label className="field">
          بیعانه دریافت‌شده (تومان)
          <input
            name="deposit"
            type="number"
            min="0"
            step="1"
            required
            defaultValue="0"
          />
        </label>
        <label className="field">
          دوره (اختیاری)
          <select name="courseId">
            <option value="">هنوز مشخص نیست</option>
            {data.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          تاریخ دریافت
          <PersianDateInput
            name="date"
            defaultValue={today()}
            max={today()}
            required
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="btn primary" disabled={busy}>
        ذخیره ثبت‌نام موقت و بیعانه
      </button>
    </form>
  );
}
export function ExistingEnrollment({
  data,
  courseId,
  classId = "",
  save,
}: {
  data: Data;
  courseId: string;
  classId?: string;
  save: (d: Data) => Promise<boolean>;
}) {
  const [selected, setSelected] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const course = data.courses.find((c) => c.id === courseId);
  if (!course) return null;
  const candidates = data.students
    .filter((s) => !s.deleted && !s.provisional && s.nationalId)
    .filter(
      (s, i, list) =>
        list.findIndex((x) => x.nationalId === s.nationalId) === i,
    )
    .filter(
      (s) =>
        !data.students.some(
          (x) =>
            !x.deleted &&
            x.nationalId === s.nationalId &&
            x.courseId === courseId,
        ),
    );
  return (
    <details className="compact-history">
      <summary>افزودن هنرجوی موجود به {classId ? "کلاس" : "دوره"}</summary>
      <p>مشخصات قبلی استفاده می‌شود؛ شهریه و پرداخت این دوره مستقل است.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            source = candidates.find((s) => s.id === selected);
          if (!source) return;
          setBusy(true);
          try {
            const { upfront, ...terms } = readTerms(f, course.installment);
            const id = uid();
            const record: Student = {
              ...source,
              ...terms,
              id,
              courseId,
              classId,
              joined: today(),
              notes: "",
              deleted: false,
            };
            if (
              await save({
                ...data,
                students: [...data.students, record],
                transactions: upfront
                  ? [
                      ...data.transactions,
                      {
                        id: uid(),
                        kind: "income",
                        studentId: id,
                        teacherId: "",
                        amount: upfront,
                        date: today(),
                        method: "ثبت هنگام ثبت‌نام",
                        note: "ثبت‌نام هنرجوی موجود در دوره جدید",
                      },
                    ]
                  : data.transactions,
              })
            ) {
              setSelected("");
              setError("ثبت‌نام در این دوره ذخیره شد.");
            }
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="field">
          انتخاب از هنرجویان
          <select
            required
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            <option value="">انتخاب هنرجو</option>
            {candidates.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.nationalId}
              </option>
            ))}
          </select>
        </label>
        {!candidates.length && (
          <p>
            هنرجوی واجد شرایطی نیست؛ افراد ثبت‌نام‌شدهٔ همین دوره در فهرست عضویت
            کلاس قرار دارند.
          </p>
        )}
        {selected && (
          <>
            <div className="form-grid">
              <PaymentTerms base={course.installment} cashPrice={course.cash} />
            </div>
            <button className="btn primary" disabled={busy}>
              تأیید افزودن هنرجو به دوره
            </button>
          </>
        )}
        {error && <p role="status">{error}</p>}
      </form>
    </details>
  );
}
