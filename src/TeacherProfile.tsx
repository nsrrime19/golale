import { type Data, num, dateFa } from "./model";
import { teacherClasses } from "./teacherProgress";
export function TeacherProfile({ data, id }: { data: Data; id: string }) {
  const teacher = data.teachers.find((t) => t.id === id);
  if (!teacher) return null;
  const classes = teacherClasses(data, id);
  return (
    <div className="teacher-profile">
      <div className="profile-top">
        <span className="big-avatar av1">{teacher.name[0]}</span>
        <div>
          <h2>{teacher.name}</h2>
          <p>{teacher.specialty}</p>
        </div>
        <span className="badge success">
          {num(classes.filter((c) => c.progress.status === "active").length)}{" "}
          کلاس در جریان
        </span>
      </div>
      <div className="profile-info">
        {[
          ["شماره تماس", teacher.phone],
          ["کد ملی", teacher.nationalId],
          ["ایمیل", teacher.email],
          ["نشانی", teacher.address],
        ].map(([label, value]) => (
          <span key={label}>
            {label}
            <b>{value || "ثبت نشده"}</b>
          </span>
        ))}
      </div>
      {teacher.notes && <p className="muted">{teacher.notes}</p>}
      <p className="form-note">
        {num(
          new Set(
            classes
              .filter((c) => c.progress.status === "active")
              .map((c) => c.courseId),
          ).size,
        )}{" "}
        رشته آموزشی در جریان ·{" "}
        {num(classes.reduce((n, c) => n + c.progress.completed, 0))} جلسه
        ثبت‌شده در مجموع
      </p>
      <h3>دوره‌ها و پیشرفت جلسات</h3>
      <p className="muted">
        تعداد جلسات گذشته بر اساس تاریخ‌های دارای حضور و غیاب ثبت‌شده است، نه
        تخمین تقویمی.
      </p>
      {classes.map((c) => (
        <section className="teacher-course" key={c.id}>
          <div className="teacher-course-heading">
            <h3>{c.name}</h3>
            <span
              className={
                "badge " +
                (c.progress.status === "completed" ? "neutral" : "success")
              }
            >
              {c.progress.status === "active"
                ? "در جریان"
                : c.progress.status === "upcoming"
                  ? "شروع نشده"
                  : "تکمیل جلسات"}
            </span>
          </div>
          <p>
            {data.courses.find((x) => x.id === c.courseId)?.name} ·{" "}
            {c.days.join("، ")} · {c.time} تا {c.end}
          </p>
          <p>
            شروع: {dateFa(c.start)} ·{" "}
            {num(data.students.filter((s) => s.classId === c.id).length)} هنرجو
          </p>
          <div className="progress-track">
            <span style={{ width: c.progress.percent + "%" }} />
          </div>
          <div className="price-row">
            <span>
              {num(c.progress.completed)} جلسه ثبت‌شده از {num(c.sessions)}
            </span>
            <b>{num(c.progress.remaining)} جلسه باقی‌مانده</b>
          </div>
        </section>
      ))}
      {!classes.length && (
        <p className="muted">هنوز کلاسی به این استاد اختصاص داده نشده است.</p>
      )}
    </div>
  );
}
