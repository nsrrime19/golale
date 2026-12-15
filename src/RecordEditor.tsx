import { useState } from "react";
import { type Data, type Student, type Teacher } from "./model";
import { PersianDateInput } from "./PersianDateInput";
import { createInstallments } from "./records";

type Props = {
  data: Data;
  student?: Student;
  teacher?: Teacher;
  busy: boolean;
  saveStudent: (s: Student, reset: boolean) => Promise<void>;
  saveTeacher: (t: Teacher) => Promise<void>;
};
export function RecordEditor({
  data,
  student,
  teacher,
  busy,
  saveStudent,
  saveTeacher,
}: Props) {
  const entity = student || teacher!;
  const [error, setError] = useState("");
  const [plan, setPlan] = useState(student?.plan || "cash");
  const [courseId, setCourseId] = useState(student?.courseId || "");
  const [tuition, setTuition] = useState(student?.tuition || 0);
  const [count, setCount] = useState(
    student?.installments?.length ||
      Number(student?.notes.match(/تعداد اقساط توافقی: (\d+)/)?.[1]) ||
      3,
  );
  const [due, setDue] = useState(
    student?.installments?.[0]?.due || student?.due || "",
  );
  const field = (
    label: string,
    name: string,
    value: string,
    required = false,
    type = "text",
  ) => (
    <label className="field">
      <span>{label}</span>
      <input name={name} type={type} defaultValue={value} required={required} />
    </label>
  );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setError("");
        const f = new FormData(e.currentTarget);
        const get = (key: string) => String(f.get(key) || "").trim();
        const digits = (value: string) =>
          value.replace(/[۰-۹]/g, (n) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(n)));
        try {
          if (student) {
            const nationalId = digits(get("nationalId"));
            const phone = digits(get("phone"));
            if (!/^\d{10}$/.test(nationalId) || !/^09\d{9}$/.test(phone))
              throw Error("کد ملی ۱۰ رقمی و شماره موبایل معتبر وارد کنید.");
            if (!Number.isSafeInteger(tuition) || tuition < 1)
              throw Error("شهریه معتبر وارد کنید.");
            const reset =
              plan !== student.plan ||
              tuition !== student.tuition ||
              (plan === "installment" &&
                (count !== student.installments?.length ||
                  due !== student.installments?.[0]?.due));
            const installments =
              plan === "installment"
                ? reset
                  ? createInstallments(tuition, count, due)
                  : student.installments
                : undefined;
            await saveStudent(
              {
                ...student,
                name: get("name"),
                nationalId,
                phone,
                notes: get("notes"),
                courseId,
                classId: get("classId"),
                plan,
                tuition,
                due: plan === "installment" ? due : "",
                installments,
              },
              reset,
            );
          } else
            await saveTeacher({
              ...teacher!,
              name: get("name"),
              specialty: get("specialty"),
              phone: digits(get("phone")),
              nationalId: digits(get("nationalId")),
              email: get("email"),
              address: get("address"),
              notes: get("notes"),
            });
        } catch (e) {
          setError((e as Error).message);
        }
      }}
    >
      <div className="form-grid">
        {field("نام و نام خانوادگی", "name", entity.name, true)}
        {field("شماره تماس", "phone", entity.phone, Boolean(student), "tel")}
        {field(
          "کد ملی",
          "nationalId",
          entity.nationalId || "",
          Boolean(student),
        )}
        {teacher && (
          <>
            {field("تخصص", "specialty", teacher.specialty, true)}
            {field("ایمیل", "email", teacher.email || "", false, "email")}
            {field("نشانی", "address", teacher.address || "")}
          </>
        )}
        {student && (
          <>
            <label className="field">
              <span>رشته آموزشی</span>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
              >
                {data.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>کلاس</span>
              <select
                key={courseId}
                name="classId"
                defaultValue={
                  data.classes.some(
                    (c) => c.id === student.classId && c.courseId === courseId,
                  )
                    ? student.classId
                    : ""
                }
              >
                <option value="">بدون کلاس</option>
                {data.classes
                  .filter((c) => c.courseId === courseId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="field">
              <span>شهریه توافقی (تومان)</span>
              <input
                aria-label="شهریه توافقی"
                type="number"
                min="1"
                step="1"
                required
                value={tuition}
                onChange={(e) => setTuition(Number(e.target.value))}
              />
            </label>
            <label className="field">
              <span>شیوه پرداخت</span>
              <select value={plan} onChange={(e) => setPlan(e.target.value)}>
                <option value="cash">نقدی</option>
                <option value="installment">اقساطی</option>
              </select>
            </label>
            {plan === "installment" && (
              <>
                <label className="field">
                  <span>تعداد اقساط</span>
                  <input
                    type="number"
                    aria-label="تعداد اقساط"
                    min="1"
                    max="60"
                    step="1"
                    required
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                  />
                </label>
                <label className="field">
                  <span>سررسید اولین قسط</span>
                  <PersianDateInput
                    required
                    value={due}
                    onChange={setDue}
                    label="سررسید اولین قسط"
                  />
                </label>
                <p className="form-note">
                  اقساط به‌صورت ماهانه و مساوی تنظیم می‌شوند. با تغییر برنامه،
                  پرداخت‌های قبلی به‌ترتیب اقساط منظور می‌شوند؛ دریافتی جدیدی
                  ثبت نمی‌شود.
                </p>
              </>
            )}
          </>
        )}
        {field("توضیحات", "notes", entity.notes || "")}
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button className="btn primary full" disabled={busy}>
        ذخیره تغییرات
      </button>
    </form>
  );
}
