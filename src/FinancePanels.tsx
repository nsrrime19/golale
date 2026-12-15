import { useState } from "react";
import {
  type Data,
  type Transaction,
  num,
  dateFa,
  today,
  effectiveAmount,
} from "./model";
import { cashbook, monthRange, cashFlow } from "./finance";
import { PersianDateInput } from "./PersianDateInput";
export function Cashbooks({ data }: { data: Data }) {
  const [date, setDate] = useState(today());
  const [mode, setMode] = useState("day");
  const range = mode === "day" ? { from: date, to: date } : monthRange(date);
  const book = cashbook(data, range.from, range.to);
  return (
    <section className="panel panel-padding">
      <h2>صندوق روزانه و ماهانه</h2>
      <div className="settings-buttons">
        <button
          className={"btn " + (mode === "day" ? "primary" : "secondary")}
          onClick={() => setMode("day")}
        >
          صندوق روزانه
        </button>
        <button
          className={"btn " + (mode === "month" ? "primary" : "secondary")}
          onClick={() => setMode("month")}
        >
          صندوق ماهانه
        </button>
        <PersianDateInput label="تاریخ صندوق" value={date} onChange={setDate} />
      </div>
      <p className="muted">
        {dateFa(range.from)} تا {dateFa(range.to)} · برگشت وجه و اصلاحات در
        تاریخ ثبت خودشان محاسبه می‌شوند.
      </p>
      <div className="profile-info">
        {[
          ["مانده ابتدای بازه", book.opening],
          ["دریافتی خالص", book.income],
          ["پرداختی خالص", book.out],
          ["تغییر موجودی", book.movement],
          ["مانده پایان بازه", book.closing],
        ].map(([label, value]) => (
          <span key={label}>
            {label}
            <b>{num(Number(value))} تومان</b>
          </span>
        ))}
      </div>
      <details>
        <summary>تراکنش‌های این بازه</summary>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>تاریخ</th>
                <th>شرح</th>
                <th>تغییر موجودی (تومان)</th>
              </tr>
            </thead>
            <tbody>
              {data.transactions
                .filter((t) => t.date >= range.from && t.date <= range.to)
                .map((t) => (
                  <tr key={t.id}>
                    <td>{dateFa(t.date)}</td>
                    <td>{t.note || "بدون توضیح"}</td>
                    <td>{num(cashFlow(data, t))}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="muted">
        مانده بر اساس تراکنش‌های ثبت‌شده است و لزوماً موجودی نقدی یا بانکی شما
        نیست.
      </p>
    </section>
  );
}
export function ReversalForm({
  data,
  transaction,
  save,
  busy,
}: {
  data: Data;
  transaction: Transaction;
  save: (amount: number, reason: string, date: string) => Promise<void>;
  busy: boolean;
}) {
  const [error, setError] = useState("");
  const [date, setDate] = useState(today());
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const f = new FormData(e.currentTarget);
        try {
          await save(Number(f.get("amount")), String(f.get("reason")), date);
        } catch (e) {
          setError((e as Error).message);
        }
      }}
    >
      <h3>برگشت یا اصلاح پرداخت</h3>
      <p>
        اصل رسید نگه داشته می‌شود؛ اصلاح با مبلغ و علت جداگانه در دفتر مالی ثبت
        می‌شود.
      </p>
      <div className="form-grid">
        <label className="field">
          مبلغ برگشت (تومان)
          <input
            name="amount"
            type="number"
            min="1"
            max={effectiveAmount(data, transaction)}
            defaultValue={effectiveAmount(data, transaction)}
            required
          />
        </label>
        <label className="field">
          علت اصلاح
          <input name="reason" required />
        </label>
        <PersianDateInput
          label="تاریخ اصلاح"
          value={date}
          min={transaction.date}
          max={today()}
          onChange={setDate}
        />
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="btn primary" disabled={busy}>
        ثبت برگشت با حفظ اصل رسید
      </button>
    </form>
  );
}
export function CancellationForm({
  amount,
  busy,
  save,
}: {
  amount: number;
  busy: boolean;
  save: (reason: string) => Promise<void>;
}) {
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const f = new FormData(e.currentTarget);
        try {
          await save(String(f.get("reason")));
        } catch (e) {
          setError((e as Error).message);
        }
      }}
    >
      <h3>لغو ثبت‌نام و کسر دریافتی</h3>
      <p>
        مبلغ {num(amount)} تومان از جمع دریافتی کسر و با علت زیر در امور مالی
        ثبت می‌شود. این کار فقط ثبت حسابداری است؛ انتقال بانکی یا برگشت خودکار
        پول انجام نمی‌دهد.
      </p>
      <label className="field">
        علت حذف و کسر مبلغ
        <input name="reason" required />
      </label>
      <p className="muted">
        اصل رسیدها حفظ می‌شوند. بازگرداندن پرونده، مبلغ برگشت‌خورده را دوباره
        دریافت‌شده حساب نمی‌کند.
      </p>
      {error && <p role="alert">{error}</p>}
      <button className="btn primary full" disabled={busy}>
        تأیید لغو ثبت‌نام و ثبت کسر مبلغ
      </button>
    </form>
  );
}
