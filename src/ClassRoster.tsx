import { ExistingEnrollment } from "./EnrollmentOptions";
import { useState } from "react";
import { type Data, type Classroom } from "./model";
export function ClassRoster({
  data,
  classroom,
  save,
}: {
  data: Data;
  classroom: Classroom;
  save: (d: Data) => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <details className="compact-history">
      <summary>مدیریت هنرجویان کلاس — افزودن / حذف</summary>
      <p>
        برداشتن تیک فقط عضویت در این کلاس را حذف می‌کند؛ پرونده و پرداخت‌ها حفظ
        می‌شوند.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const ids = new FormData(e.currentTarget)
            .getAll("members")
            .map(String);
          setBusy(true);
          try {
            await save({
              ...data,
              students: data.students.map((s) =>
                s.courseId !== classroom.courseId || s.deleted
                  ? s
                  : {
                      ...s,
                      classId: ids.includes(s.id)
                        ? classroom.id
                        : s.classId === classroom.id
                          ? ""
                          : s.classId,
                    },
              ),
            });
          } finally {
            setBusy(false);
          }
        }}
      >
        {data.students
          .filter((s) => !s.deleted && s.courseId === classroom.courseId)
          .map((s) => (
            <label className="check-line" key={s.id}>
              <input
                name="members"
                type="checkbox"
                value={s.id}
                defaultChecked={s.classId === classroom.id}
              />
              {s.name}
              {s.classId && s.classId !== classroom.id
                ? " (انتقال از کلاس دیگر)"
                : ""}
            </label>
          ))}
        <button className="btn secondary" disabled={busy}>
          ذخیره فهرست هنرجویان
        </button>
      </form>
      <ExistingEnrollment
        data={data}
        courseId={classroom.courseId}
        classId={classroom.id}
        save={save}
      />
    </details>
  );
}
