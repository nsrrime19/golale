import { PersianDateInput } from "./PersianDateInput";
import { useState } from "react";
import { type Data, type Student, type Teacher } from "./model";
import { PaymentTerms, readTerms } from "./PaymentTerms";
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
  const [courseId, setCourseId] = useState(student?.courseId || "");
  const [base, setBase] = useState(
    student?.originalTuition ?? student?.tuition ?? 0,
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
        const digits = (v: string) =>
          v.replace(/[۰-۹]/g, (n) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(n)));
        try {
          if (student) {
            const nationalId = digits(get("nationalId")),
              phone = digits(get("phone"));
            if (!/^\d{10}$/.test(nationalId) || !/^09\d{9}$/.test(phone))
              throw Error("کد ملی ۱۰ رقمی و شماره موبایل معتبر وارد کنید.");
            const { upfront: _, ...terms } = readTerms(f, base);
            const reset =
              JSON.stringify(terms.installments) !==
                JSON.stringify(student.installments) ||
              terms.plan !== student.plan ||
              terms.tuition !== student.tuition;
            await saveStudent(
              {
                ...student,
                ...terms,
                provisional: false,
                name: get("name"),
                fatherName: get("fatherName"),
                birthDate: get("birthDate"),
                issuancePlace: get("issuancePlace"),
                nationalId,
                phone,
                notes: get("notes"),
                courseId,
                classId: get("classId"),
                documentsReceived: f.get("documentsReceived") === "on",
                documentsNotes: get("documentsNotes"),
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
        {student && field("نام پدر", "fatherName", student.fatherName || "")}
        {student && (
          <>
            <label className="field">
              <span>تاریخ تولد (اختیاری)</span>
              <PersianDateInput
                name="birthDate"
                defaultValue={student.birthDate}
                max={new Date().toISOString().slice(0, 10)}
              />
            </label>
            {field(
              "محل صدور شناسنامه",
              "issuancePlace",
              student.issuancePlace || "",
            )}
          </>
        )}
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
                required
                onChange={(e) => {
                  setCourseId(e.target.value);
                  if (student?.provisional)
                    setBase(
                      data.courses.find((c) => c.id === e.target.value)
                        ?.installment || 0,
                    );
                }}
              >
                <option value="" disabled>
                  انتخاب دوره برای قطعی کردن ثبت‌نام
                </option>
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
              <span>شهریه اصلی (تومان)</span>
              <input
                type="number"
                aria-label="شهریه اصلی"
                min="1"
                required
                value={base}
                onChange={(e) => setBase(Number(e.target.value))}
              />
            </label>
            <PaymentTerms base={base} student={student} />
            <label className="field">
              <span>وضعیت مدارک</span>
              <label className="check-line">
                <input
                  type="checkbox"
                  name="documentsReceived"
                  defaultChecked={student.documentsReceived}
                />{" "}
                مدارک تحویل شده است
              </label>
            </label>
            <label className="field">
              <span>توضیحات مدارک</span>
              <textarea
                name="documentsNotes"
                rows={3}
                defaultValue={student.documentsNotes || ""}
              />
            </label>
            <p className="form-note">
              با تغییر برنامه اقساط، مبالغ دریافتی قبلی حفظ و به‌ترتیب سررسید
              منظور می‌شوند. برای اصلاح دریافت واقعی از امور مالی استفاده کنید.
            </p>
          </>
        )}
        <label className="field">
          <span>{student ? "توضیحات هنرجو" : "توضیحات"}</span>
          <textarea name="notes" rows={3} defaultValue={entity.notes || ""} />
        </label>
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
