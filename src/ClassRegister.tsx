import { useState } from "react";
import { type Data, dateFa, num, scheduleLabel } from "./model";
export function ClassRegister({
  data,
  classId,
}: {
  data: Data;
  classId: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const c = data.classes.find((c) => c.id === classId);
  if (!c) return null;
  const students = data.students.filter(
    (s) => !s.deleted && s.classId === classId,
  );
  const sessions = data.sessions
    .filter((s) => s.classId === classId)
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <section className="class-register">
      <div className="register-actions">
        <button
          className="btn secondary"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "بستن دفتر کلاسی" : "مشاهده دفتر کلاسی"}
        </button>
        <button
          className="btn primary"
          onClick={() => {
            document.body.classList.add("printing-register");
            window.print();
            document.body.classList.remove("printing-register");
          }}
        >
          چاپ دفتر کلاسی
        </button>
      </div>
      <div
        className={
          expanded ? "register-paper" : "register-paper register-collapsed"
        }
      >
        <h2>دفتر کلاسی · {c.name}</h2>
        <p>
          استاد: {data.teachers.find((t) => t.id === c.teacherId)?.name} · دوره:{" "}
          {data.courses.find((x) => x.id === c.courseId)?.name}
        </p>
        <p>
          {scheduleLabel(c)} · تعداد جلسات دوره: {num(c.sessions)}
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>ردیف</th>
                <th>نام هنرجو</th>
                {(sessions.length
                  ? sessions.map((s) => s.date)
                  : Array.from({ length: 8 }, (_, i) => "جلسه " + num(i + 1))
                ).map((d, i) => (
                  <th key={i}>{sessions.length ? dateFa(d) : d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {students.map((s, i) => (
                <tr key={s.id}>
                  <td>{num(i + 1)}</td>
                  <td>{s.name}</td>
                  {(sessions.length ? sessions : Array(8).fill(null)).map(
                    (session, j) => (
                      <td key={j}>{session?.marks[s.id] || " "}</td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          امضای استاد: ........................　 تأیید آموزشگاه:
          ........................
        </p>
      </div>
    </section>
  );
}
