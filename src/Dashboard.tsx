import {
  ArrowUpLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ClipboardCheck,
  Clock,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { type Data, dateFa, num, today, classOnDay, classSlot } from "./model";

/** Public-facing overview: never render tuition, transactions or payment status here. */
export function Dashboard({
  data,
  go,
}: {
  data: Data;
  go: (page: string) => void;
}) {
  const dayName = new Intl.DateTimeFormat("fa-IR", {
    weekday: "long",
    timeZone: "Asia/Tehran",
  }).format(new Date());
  const holiday = data.holidays?.find((h) => h.date === today());
  const classes = [
    ...data.classes
      .filter(
        (c) =>
          classOnDay(c, dayName) &&
          c.start <= today() &&
          (!c.finish || c.finish >= today()) &&
          !c.makeups?.some((m) => m.originalDate === today()),
      )
      .map((c) => ({ ...c, ...classSlot(c, dayName) })),
    ...data.classes.flatMap((c) =>
      (c.makeups || [])
        .filter((m) => m.date === today())
        .map((m) => ({
          ...c,
          id: c.id + "-" + m.id,
          name: c.name + " · جبرانی",
          time: m.time,
          end: m.end,
        })),
    ),
  ];
  const sessions = data.sessions.filter((s) => s.date === today());
  const latest = [...data.students.filter((s) => !s.deleted)]
    .reverse()
    .slice(0, 5);
  const stats = [
    {
      title: "هنرجویان آموزشگاه",
      value: data.students.filter((s) => !s.deleted).length,
      note: "ثبت‌نام‌های ثبت‌شده",
      Icon: Users,
      color: "green",
      target: "students",
    },
    {
      title: "کلاس‌های امروز",
      value: classes.length,
      note: dayName + "، " + dateFa(today(), true),
      Icon: CalendarDays,
      color: "blue",
      target: "classes",
    },
    {
      title: "استادهای آموزشگاه",
      value: data.teachers.filter((t) => !t.deleted).length,
      note: "همراهان مسیر یادگیری",
      Icon: GraduationCap,
      color: "purple",
      target: "teachers",
    },
    {
      title: "جلسات ثبت‌شده امروز",
      value: sessions.length,
      note: "دفتر حضور و غیاب",
      Icon: ClipboardCheck,
      color: "orange",
      target: "attendance",
    },
  ];
  return (
    <div className="public-dashboard" data-testid="public-dashboard">
      {holiday && (
        <p className="form-note">
          امروز تعطیلی آموزشگاه است: {holiday.title}. جلسات جبرانی را بررسی
          کنید.
        </p>
      )}
      <div className="stats">
        {stats.map(({ title, value, note, Icon, color, target }) => (
          <button
            type="button"
            className="stat stat-link"
            key={title}
            onClick={() => go(target)}
            aria-label={"مشاهده " + title}
          >
            <div className="stat-head">
              <span>{title}</span>
              <span className={"stat-icon " + color}>
                <Icon />
              </span>
            </div>
            <strong>
              {num(value)}{" "}
              <small>
                {title === "هنرجویان آموزشگاه" || title === "استادهای آموزشگاه"
                  ? "نفر"
                  : "کلاس"}
              </small>
            </strong>
            <div className="stat-note">{note}</div>
          </button>
        ))}
      </div>
      <div className="dashboard-middle operational-grid">
        <section className="panel schedule-panel">
          <div className="panel-head">
            <div>
              <h2>کلاس‌های امروز</h2>
              <p>برنامه روزانه آموزشگاه، یک‌جا و مرتب</p>
            </div>
            <span className="count-pill">{num(classes.length)} کلاس</span>
          </div>
          <div className="schedule-list">
            {classes.map((c, i) => (
              <div className="schedule-item" key={c.id}>
                <span
                  className={
                    "schedule-symbol " + ["peach", "purple", "blue"][i % 3]
                  }
                >
                  <BookOpen size={20} />
                </span>
                <div>
                  <b>{c.name}</b>
                  <p>
                    <GraduationCap size={13} />
                    {data.teachers.find((t) => t.id === c.teacherId)?.name ||
                      "بدون استاد"}
                  </p>
                  <div className="schedule-meta">
                    <span>
                      <Clock size={12} />
                      {c.time} تا {c.end}
                    </span>
                    <span>
                      <Users size={12} />
                      {num(
                        data.students.filter(
                          (s) => !s.deleted && s.classId === c.id,
                        ).length,
                      )}{" "}
                      هنرجو
                    </span>
                  </div>
                </div>
                <button
                  className="icon-btn schedule-open"
                  aria-label={"برنامه کلاس " + c.name}
                  onClick={() => go("classes")}
                >
                  <ChevronLeft size={18} />
                </button>
              </div>
            ))}
            {!classes.length && (
              <div className="empty">
                <CalendarDays size={28} />
                <b>امروز کلاسی ندارید</b>
                <p>برنامه روزهای دیگر را در بخش کلاس‌ها ببینید.</p>
              </div>
            )}
          </div>
          <button className="panel-link" onClick={() => go("classes")}>
            مشاهده همه کلاس‌ها
            <ArrowUpLeft size={15} />
          </button>
        </section>
        <section className="panel daily-checklist">
          <div className="panel-head">
            <div>
              <h2>میز کار روزانه</h2>
              <p>روی آموزش و برنامه امروز تمرکز کنید</p>
            </div>
            <CheckCircle2 size={21} />
          </div>
          <button onClick={() => go("attendance")}>
            <span className="quick-icon green">
              <ClipboardCheck size={19} />
            </span>
            <span>
              <b>ثبت حضور و غیاب</b>
              <small>دفتر جلسات و وضعیت حضور هنرجوها</small>
            </span>
            <ChevronLeft size={17} />
          </button>
          <button onClick={() => go("classes")}>
            <span className="quick-icon blue">
              <CalendarDays size={19} />
            </span>
            <span>
              <b>برنامه و کلاس‌بندی</b>
              <small>روز، ساعت و استاد هر کلاس</small>
            </span>
            <ChevronLeft size={17} />
          </button>
          <button onClick={() => go("teachers")}>
            <span className="quick-icon purple">
              <GraduationCap size={19} />
            </span>
            <span>
              <b>فهرست استادها</b>
              <small>اطلاعات آموزشی و کلاس‌های استادها</small>
            </span>
            <ChevronLeft size={17} />
          </button>
          <div className="overview-privacy">
            <ShieldCheck size={20} />
            <p>
              <b>نمای کلی بدون اطلاعات مالی</b>
              <span>
                اطلاعات مالی را فقط در بخش‌های مدیریتی مربوط به آن بررسی کنید.
              </span>
            </p>
          </div>
        </section>
      </div>
      <section className="panel students-panel">
        <div className="panel-head">
          <div>
            <h2>آخرین ثبت‌نام‌ها</h2>
            <p>فقط اطلاعات آموزشی؛ بدون نمایش شهریه و وضعیت پرداخت</p>
          </div>
          <button className="text-btn" onClick={() => go("students")}>
            مدیریت هنرجویان
            <ChevronLeft size={15} />
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>هنرجو</th>
                <th>رشته آموزشی</th>
                <th>کلاس</th>
                <th>تاریخ ثبت‌نام</th>
              </tr>
            </thead>
            <tbody>
              {latest.map((s, i) => (
                <tr key={s.id}>
                  <td>
                    <div className="person">
                      <span className={"avatar av" + (i % 4)}>{s.name[0]}</span>
                      <b>{s.name}</b>
                    </div>
                  </td>
                  <td>
                    {data.courses.find((c) => c.id === s.courseId)?.name || "—"}
                  </td>
                  <td>
                    {data.classes.find((c) => c.id === s.classId)?.name ||
                      "تعیین نشده"}
                  </td>
                  <td>{dateFa(s.joined)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!latest.length && (
            <div className="empty">
              <Users size={28} />
              <b>هنوز هنرجویی ثبت نشده است</b>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
