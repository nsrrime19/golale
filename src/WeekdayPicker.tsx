import { weekdays, type ClassSlot } from "./model";
export function WeekdayPicker({
  defaultDays = [],
  slots = [],
}: {
  defaultDays?: string[];
  slots?: ClassSlot[];
}) {
  return (
    <fieldset className="weekday-picker">
      <legend>روزهای برگزاری کلاس</legend>
      <p>
        روزها را انتخاب کنید. ساعت اختصاصی هر روز اختیاری است؛ خانهٔ خالی از ساعت
        عمومی کلاس استفاده می‌کند.
      </p>
      <div className="weekday-options">
        {weekdays.map((day) => (
          <label key={day}>
            <input
              type="checkbox"
              name="days"
              value={day}
              defaultChecked={defaultDays.includes(day)}
            />
            <span>{day}</span>
          </label>
        ))}
      </div>
      <details>
        <summary>تعیین ساعت جداگانه برای هر روز</summary>
        {weekdays.map((day, index) => (
          <div className="installment-row" key={day}>
            <b>{day}</b>
            <label>
              شروع
              <input
                aria-label={`شروع ${day}`}
                type="time"
                name={`slot-time-${index}`}
                defaultValue={slots.find((s) => s.day === day)?.time || ""}
              />
            </label>
            <label>
              پایان
              <input
                aria-label={`پایان ${day}`}
                type="time"
                name={`slot-end-${index}`}
                defaultValue={slots.find((s) => s.day === day)?.end || ""}
              />
            </label>
          </div>
        ))}
      </details>
    </fieldset>
  );
}
