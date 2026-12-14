import { weekdays } from "./model";
export function WeekdayPicker({
  defaultDays = [],
}: {
  defaultDays?: string[];
}) {
  return (
    <fieldset className="weekday-picker">
      <legend>روزهای برگزاری کلاس</legend>
      <p>
        می‌توانید چند روز انتخاب کنید؛ ساعت شروع و پایان در همه روزهای انتخابی
        یکسان است.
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
    </fieldset>
  );
}
