import { useState } from "react";
import { weekdays, type ClassSlot } from "./model";
export function WeekdayPicker({
  defaultDays = [],
  slots = [],
  time = "",
  end = "",
}: {
  defaultDays?: string[];
  slots?: ClassSlot[];
  time?: string;
  end?: string;
}) {
  const [days, setDays] = useState(defaultDays);
  return (
    <fieldset className="weekday-picker">
      <legend>روزهای برگزاری کلاس</legend>
      <p>
        روزهای برگزاری را انتخاب و ساعت شروع و پایان همان روزها را وارد کنید.
      </p>
      <div className="weekday-options">
        {weekdays.map((day) => (
          <label key={day}>
            <input
              type="checkbox"
              name="days"
              value={day}
              checked={days.includes(day)}
              onChange={(e) =>
                setDays(
                  e.target.checked
                    ? [...days, day]
                    : days.filter((d) => d !== day),
                )
              }
            />
            <span>{day}</span>
          </label>
        ))}
      </div>
      <div className="day-slots">
        {weekdays.map(
          (day, index) =>
            days.includes(day) && (
              <div className="installment-row" key={day}>
                <b>{day}</b>
                <label>
                  شروع
                  <input
                    aria-label={`شروع ${day}`}
                    type="time"
                    required
                    name={`slot-time-${index}`}
                    defaultValue={
                      slots.find((s) => s.day === day)?.time || time
                    }
                  />
                </label>
                <label>
                  پایان
                  <input
                    aria-label={`پایان ${day}`}
                    type="time"
                    required
                    name={`slot-end-${index}`}
                    defaultValue={slots.find((s) => s.day === day)?.end || end}
                  />
                </label>
              </div>
            ),
        )}
      </div>
    </fieldset>
  );
}
