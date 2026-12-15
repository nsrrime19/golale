import { useState } from "react";
import { type Data, type Student, num, dateFa, today } from "./model";
import { installmentStatus } from "./records";
import { PersianDateInput } from "./PersianDateInput";
export function InstallmentPanel({
  data,
  student,
  pay,
  configure,
}: {
  data: Data;
  student: Student;
  pay: (id: string) => void;
  configure: () => void;
}) {
  if (student.plan !== "installment") return null;
  const rows = installmentStatus(data, student);
  return (
    <section className="installment-panel">
      <h3>برنامه اقساط</h3>
      {!rows.length ? (
        <p className="muted">برای این پرونده هنوز جدول اقساط تنظیم نشده است.</p>
      ) : (
        <>
          <p className="muted">
            {num(rows.filter((i) => !i.remaining).length)} از {num(rows.length)}{" "}
            قسط پرداخت شده
          </p>
          {rows.map((item, index) => (
            <div className="installment-row" key={item.id}>
              <div>
                <b>قسط {num(index + 1)}</b>
                <small>سررسید: {dateFa(item.due)}</small>
              </div>
              <div>
                <b>{num(item.amount)} تومان</b>
                <small>
                  {item.remaining
                    ? `مانده: ${num(item.remaining)} تومان`
                    : "پرداخت شده"}
                </small>
              </div>
              {item.remaining > 0 ? (
                <button className="btn secondary" onClick={() => pay(item.id)}>
                  پرداخت قسط {num(index + 1)}
                </button>
              ) : (
                <span className="badge success">تسویه شد</span>
              )}
            </div>
          ))}
        </>
      )}
      <button className="text-btn" onClick={configure}>
        {rows.length ? "ویرایش برنامه اقساط" : "تنظیم تعداد و سررسید اقساط"}
      </button>
    </section>
  );
}
export function InstallmentPayment({
  amount,
  busy,
  save,
}: {
  amount: number;
  busy: boolean;
  save: (date: string, method: string) => Promise<void>;
}) {
  const [date, setDate] = useState(today());
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const f = new FormData(e.currentTarget);
        try {
          await save(date, String(f.get("method")));
        } catch (e) {
          setError((e as Error).message);
        }
      }}
    >
      <p className="balance-strip">
        مبلغ دریافتی این قسط: <b>{num(amount)} تومان</b>
      </p>
      <div className="form-grid">
        <label className="field">
          <span>تاریخ پرداخت</span>
          <PersianDateInput
            label="تاریخ پرداخت"
            max={today()}
            required
            value={date}
            onChange={setDate}
          />
        </label>
        <label className="field">
          <span>روش پرداخت</span>
          <select name="method">
            <option>کارت به کارت</option>
            <option>انتقال بانکی</option>
            <option>نقدی</option>
            <option>کارت‌خوان</option>
          </select>
        </label>
      </div>
      <p className="form-note">
        فقط پس از دریافت وجه ثبت کنید. این مبلغ به جمع دریافتی اضافه می‌شود.
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button className="btn primary full" disabled={busy || amount <= 0}>
        تأیید دریافت قسط
      </button>
    </form>
  );
}
