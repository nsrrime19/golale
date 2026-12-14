import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  isoToJalali,
  jalaliToIso,
  jalaaliMonthLength,
  persianMonths,
} from "./dates";
import { today, num, dateFa, weekdays } from "./model";
export function PersianDateInput({
  value,
  defaultValue = "",
  onChange,
  name,
  required = false,
  min,
  max,
  label = "انتخاب تاریخ شمسی",
}: {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  required?: boolean;
  min?: string;
  max?: string;
  label?: string;
}) {
  const [local, setLocal] = useState(defaultValue),
    [open, setOpen] = useState(false);
  const actual = value ?? local;
  const initial = isoToJalali(actual || today());
  const [year, setYear] = useState(initial.jy),
    [month, setMonth] = useState(initial.jm);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const choose = (iso: string) => {
    setLocal(iso);
    onChange?.(iso);
    setOpen(false);
  };
  const shift = (step: number) => {
    const m = month - 1 + step;
    const y = year + Math.floor(m / 12);
    if (y < 1300 || y > 1500) return;
    setYear(y);
    setMonth(((m + 12) % 12) + 1);
  };
  const first =
    (new Date(jalaliToIso(year, month, 1) + "T12:00:00Z").getUTCDay() + 1) % 7;
  return (
    <div className="persian-date" ref={ref}>
      <div className="persian-date-control">
        <input
          aria-label={label}
          aria-expanded={open}
          aria-haspopup="dialog"
          value={actual ? dateFa(actual) : ""}
          placeholder="انتخاب تاریخ شمسی"
          readOnly
          required={required}
          onClick={() => {
            if (actual) {
              const j = isoToJalali(actual);
              setYear(j.jy);
              setMonth(j.jm);
            }
            setOpen(!open);
          }}
        />
        <button
          type="button"
          className="icon-btn"
          aria-label={"باز کردن تقویم " + label}
          onClick={() => setOpen(!open)}
        >
          <CalendarDays size={17} />
        </button>
      </div>
      {name && <input type="hidden" name={name} value={actual} />}
      <input
        className="date-validity"
        tabIndex={-1}
        aria-hidden="true"
        required={required}
        value={actual}
        onChange={() => {}}
        onInvalid={() => setOpen(true)}
      />
      {open && (
        <div
          className="persian-calendar"
          role="dialog"
          aria-label={label + "؛ تقویم شمسی"}
        >
          <div className="calendar-heading">
            <button
              type="button"
              className="icon-btn"
              aria-label="ماه قبل"
              onClick={() => shift(-1)}
            >
              <ChevronRight size={18} />
            </button>
            <select
              aria-label="ماه شمسی"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {persianMonths.map((m, i) => (
                <option value={i + 1} key={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              aria-label="سال شمسی"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {Array.from({ length: 201 }, (_, i) => 1300 + i).map((y) => (
                <option key={y} value={y}>
                  {num(y)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="icon-btn"
              aria-label="ماه بعد"
              onClick={() => shift(1)}
            >
              <ChevronLeft size={18} />
            </button>
          </div>
          <div className="calendar-grid">
            {weekdays.map((d) => (
              <span className="calendar-weekday" key={d} title={d}>
                {d[0]}
              </span>
            ))}
            {Array.from({ length: first }, (_, i) => (
              <span key={"blank" + i} />
            ))}
            {Array.from({ length: jalaaliMonthLength(year, month) }, (_, i) => {
              const iso = jalaliToIso(year, month, i + 1);
              return (
                <button
                  type="button"
                  key={iso}
                  disabled={Boolean((min && iso < min) || (max && iso > max))}
                  aria-label={dateFa(iso)}
                  aria-pressed={iso === actual}
                  className={
                    iso === actual
                      ? "selected-date"
                      : iso === today()
                        ? "today-date"
                        : ""
                  }
                  onClick={() => choose(iso)}
                >
                  {num(i + 1)}
                </button>
              );
            })}
          </div>
          <div className="calendar-footer">
            <button
              type="button"
              onClick={() => choose(today())}
              disabled={Boolean(
                (min && today() < min) || (max && today() > max),
              )}
            >
              امروز
            </button>
            <button type="button" onClick={() => choose("")}>
              <X size={12} />
              پاک کردن
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
