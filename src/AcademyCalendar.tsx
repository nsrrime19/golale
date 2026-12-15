import { useState } from "react";
import {
  type Data,
  type Classroom,
  type Makeup,
  uid,
  today,
  dateFa,
  num,
  weekdays,
  classSlot,
} from "./model";
import {
  isoToJalali,
  jalaliToIso,
  jalaaliMonthLength,
  persianMonths,
} from "./dates";
import { PersianDateInput } from "./PersianDateInput";
export const weekdayFor = (iso: string) =>
  new Intl.DateTimeFormat("fa-IR", { weekday: "long", timeZone: "UTC" }).format(
    new Date(iso + "T12:00:00Z"),
  );
export function calendarClasses(data: Data, date: string) {
  return data.classes.filter(
    (c) => c.start <= date && c.days.includes(weekdayFor(date)),
  );
}
export function AcademyCalendar({
  data,
  save,
  busy,
}: {
  data: Data;
  save: (next: Data) => Promise<boolean>;
  busy: boolean;
}) {
  const initial = isoToJalali(today());
  const [year, setYear] = useState(initial.jy),
    [month, setMonth] = useState(initial.jm),
    [selected, setSelected] = useState(today()),
    [title, setTitle] = useState(""),
    [error, setError] = useState("");
  const first = jalaliToIso(year, month, 1),
    offset = weekdays.indexOf(weekdayFor(first));
  const holiday = data.holidays?.find((h) => h.date === selected);
  return (
    <section className="panel panel-padding">
      <h2>تقویم و تعطیلی‌های آموزشگاه</h2>
      <p className="muted">
        تعطیلی‌های آموزشگاه را خودتان مشخص کنید. جلسهٔ واقع‌شده در تعطیلی حذف
        نمی‌شود؛ جبرانی آن را در پروندهٔ کلاس ثبت کنید.
      </p>
      <div className="settings-buttons">
        <label>
          سال{" "}
          <input
            type="number"
            min="1300"
            max="1500"
            value={year}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (v >= 1300 && v <= 1500) setYear(v);
            }}
          />
        </label>
        <select
          aria-label="ماه تقویم آموزشگاه"
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
        >
          {persianMonths.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
      </div>
      <div className="academy-calendar">
        {weekdays.map((d) => (
          <b key={d}>{d}</b>
        ))}
        {Array.from({ length: Math.max(0, offset) }, (_, i) => (
          <span key={"empty" + i} />
        ))}
        {Array.from({ length: jalaaliMonthLength(year, month) }, (_, i) => {
          const date = jalaliToIso(year, month, i + 1),
            h = data.holidays?.find((h) => h.date === date);
          return (
            <button
              key={date}
              className={
                (h ? "holiday " : "") + (selected === date ? "selected" : "")
              }
              title={h?.title}
              aria-label={`${dateFa(date)}${h ? " · " + h.title : ""}`}
              onClick={() => {
                setSelected(date);
                setTitle(h?.title || "");
              }}
            >
              {num(i + 1)}
              {h && <small>{h.title}</small>}
            </button>
          );
        })}
      </div>
      <h3>
        {dateFa(selected)} {holiday && "· تعطیل"}
      </h3>
      <form
        className="settings-buttons"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          if (!title.trim()) {
            setError("عنوان تعطیلی را وارد کنید.");
            return;
          }
          await save({
            ...data,
            holidays: [
              ...(data.holidays || []).filter((h) => h.date !== selected),
              { date: selected, title: title.trim() },
            ].sort((a, b) => a.date.localeCompare(b.date)),
          });
        }}
      >
        <input
          aria-label="عنوان تعطیلی"
          placeholder="علت یا عنوان تعطیلی"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <button className="btn primary" disabled={busy}>
          ثبت تعطیلی
        </button>
        {holiday && (
          <button
            type="button"
            className="btn secondary"
            disabled={busy}
            onClick={() =>
              void save({
                ...data,
                holidays: data.holidays?.filter((h) => h.date !== selected),
              })
            }
          >
            حذف تعطیلی
          </button>
        )}
      </form>
      {error && <p role="alert">{error}</p>}
      {calendarClasses(data, selected).map((c) => (
        <p key={c.id} className={holiday ? "form-note" : ""}>
          {c.name} · {classSlot(c, weekdayFor(selected)).time} تا{" "}
          {classSlot(c, weekdayFor(selected)).end}
          {holiday ? " · جلسه در تعطیلی قرار گرفته است" : ""}
          {c.makeups?.find((m) => m.originalDate === selected)
            ? ` · جبرانی: ${dateFa(c.makeups.find((m) => m.originalDate === selected)!.date)}`
            : ""}
        </p>
      ))}
      {data.classes.flatMap((c) =>
        (c.makeups || [])
          .filter((m) => m.date === selected)
          .map((m) => (
            <p key={m.id}>
              جبرانی {c.name} · {m.time} تا {m.end}
            </p>
          )),
      )}
    </section>
  );
}
export function ClassNotes({
  data,
  classroom,
  save,
  busy,
}: {
  data: Data;
  classroom: Classroom;
  save: (next: Classroom) => Promise<boolean>;
  busy: boolean;
}) {
  const [original, setOriginal] = useState(today()),
    [date, setDate] = useState(today()),
    [error, setError] = useState("");
  return (
    <section>
      <h3>توضیحات و جلسات جبرانی · {classroom.name}</h3>
      <p className="muted">{classroom.notes || "توضیحی ثبت نشده است."}</p>
      {classroom.makeups?.map((m) => (
        <div className="installment-row" key={m.id}>
          <span>
            جلسهٔ {dateFa(m.originalDate)} ← جبرانی {dateFa(m.date)} · {m.time}{" "}
            تا {m.end}
            <small>{m.note}</small>
          </span>
          <button
            className="text-btn"
            disabled={busy}
            onClick={() =>
              void save({
                ...classroom,
                makeups: classroom.makeups?.filter((x) => x.id !== m.id),
              })
            }
          >
            حذف جبرانی
          </button>
        </div>
      ))}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const f = new FormData(e.currentTarget);
          const time = String(f.get("time")),
            end = String(f.get("end"));
          setError("");
          try {
            if (
              time >= end ||
              date === original ||
              original < classroom.start ||
              !classroom.days.includes(weekdayFor(original)) ||
              classroom.makeups?.some((m) => m.originalDate === original)
            )
              throw Error(
                "تاریخ جلسهٔ اصلی، تاریخ جبرانی یا ساعت‌ها را بررسی کنید؛ هر جلسه یک جبرانی دارد.",
              );
            if (data.holidays?.some((h) => h.date === date))
              throw Error(
                "تاریخ جبرانی هم تعطیل است؛ تاریخ دیگری انتخاب کنید.",
              );
            const conflict = data.classes.some(
              (c) =>
                c.teacherId === classroom.teacherId &&
                ((c.days.includes(weekdayFor(date)) &&
                  c.start <= date &&
                  (() => {
                    const s = classSlot(c, weekdayFor(date));
                    return time < s.end && s.time < end;
                  })()) ||
                  c.makeups?.some(
                    (m) => m.date === date && time < m.end && m.time < end,
                  )),
            );
            if (conflict) throw Error("استاد در زمان جبرانی کلاس دیگری دارد.");
            const makeup: Makeup = {
              id: uid(),
              originalDate: original,
              date,
              time,
              end,
              note: String(f.get("note")),
            };
            await save({
              ...classroom,
              makeups: [...(classroom.makeups || []), makeup],
            });
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <div className="form-grid">
          <label className="field">
            تاریخ جلسهٔ اصلی
            <PersianDateInput
              label="جلسه اصلی"
              value={original}
              onChange={setOriginal}
            />
          </label>
          <label className="field">
            تاریخ جبرانی
            <PersianDateInput
              label="جلسه جبرانی"
              value={date}
              onChange={setDate}
            />
          </label>
          <label className="field">
            شروع جبرانی
            <input
              type="time"
              name="time"
              required
              defaultValue={classroom.time}
            />
          </label>
          <label className="field">
            پایان جبرانی
            <input
              type="time"
              name="end"
              required
              defaultValue={classroom.end}
            />
          </label>
          <label className="field">
            علت و توضیح
            <input
              name="note"
              required
              placeholder="جلسه در تعطیلی بود؛ جایگزین شد"
            />
          </label>
        </div>
        {data.holidays?.some((h) => h.date === original) && (
          <p className="form-note">جلسهٔ اصلی در تعطیلی ثبت‌شده قرار دارد.</p>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>
          ثبت جلسه جبرانی
        </button>
      </form>
    </section>
  );
}
