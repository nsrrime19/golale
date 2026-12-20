import { useState } from "react";
import { type Data, dateFa, num } from "./model";
export function ClassRegister({
  data,
  classId,
}: {
  data: Data;
  classId: string;
}) {
  const [expanded, setExpanded] = useState(false),
    [columns, setColumns] = useState(15),
    [filled, setFilled] = useState(false);
  const c = data.classes.find((c) => c.id === classId);
  if (!c) return null;
  const students = data.students.filter(
    (s) => !s.deleted && s.classId === classId,
  );
  const sessions = data.sessions
    .filter((s) => s.classId === classId)
    .sort((a, b) => a.date.localeCompare(b.date));
  const rowPages = Array.from(
    { length: Math.max(1, Math.ceil(students.length / 20)) },
    (_, i) => students.slice(i * 20, i * 20 + 20),
  );
  const sessionPages = Array.from(
    {
      length: Math.max(
        1,
        Math.ceil(Math.max(c.sessions, sessions.length) / columns),
      ),
    },
    (_, i) => i * columns,
  );
  return (
    <section className="class-register">
      <div className="register-actions">
        <button
          className="btn secondary"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "بستن دفتر کلاسی" : "مشاهده دفتر کلاسی"}
        </button>
        <label>
          قالب دفتر{" "}
          <select
            aria-label="تعداد ستون جلسات"
            value={columns}
            onChange={(e) => setColumns(Number(e.target.value))}
          >
            {[10, 15, 30].map((n) => (
              <option key={n} value={n}>
                {num(n)} جلسه
              </option>
            ))}
          </select>
        </label>
        <label className="check-line">
          <input
            type="checkbox"
            checked={filled}
            onChange={(e) => setFilled(e.target.checked)}
          />
          درج حضور و غیاب ثبت‌شده
        </label>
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
        {sessionPages.flatMap((offset) =>
          rowPages.map((roster, page) => (
            <article className="attendance-sheet" key={`${offset}-${page}`}>
              <h2>لیست حضور و غیاب هنرجویان</h2>
              <div className="sheet-fields">
                <span>
                  نام آموزشگاه: <b>گلاله</b>
                </span>
                <span>
                  نام کلاس / دوره: <b>{c.name}</b>
                </span>
                <span>
                  نام مدرس:{" "}
                  <b>
                    {data.teachers.find((t) => t.id === c.teacherId)?.name ||
                      "تعیین نشده"}
                  </b>
                </span>
                <span>
                  تاریخ برگزاری: {dateFa(c.start)} تا {dateFa(c.finish || "")}
                </span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th rowSpan={2} className="sheet-row">
                      ردیف
                    </th>
                    <th rowSpan={2} className="sheet-name">
                      نام و نام خانوادگی
                    </th>
                    <th colSpan={columns}>
                      جلسات {num(offset + 1)} تا {num(offset + columns)}
                    </th>
                    <th rowSpan={2} className="sheet-note">
                      ملاحظات
                    </th>
                  </tr>
                  <tr>
                    {Array.from({ length: columns }, (_, i) => (
                      <th className="sheet-date" key={i}>
                        {filled && sessions[offset + i]
                          ? dateFa(sessions[offset + i].date, true)
                          : ""}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 20 }, (_, i) => {
                    const s = roster[i];
                    return (
                      <tr key={i}>
                        <td>{num(page * 20 + i + 1)}</td>
                        <td>{s?.name || ""}</td>
                        {Array.from({ length: columns }, (_, j) => (
                          <td key={j}>
                            {filled && s
                              ? sessions[offset + j]?.marks[s.id] || ""
                              : ""}
                          </td>
                        ))}
                        <td />
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="sheet-signatures">
                <span>مهر و امضا آموزشگاه</span>
                <span>امضای استاد</span>
              </div>
            </article>
          )),
        )}
      </div>
    </section>
  );
}
