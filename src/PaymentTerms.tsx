import { useState } from "react";
import { type Student, type Installment, num, today, uid } from "./model";
import { createInstallments } from "./records";
import { PersianDateInput } from "./PersianDateInput";
export function makePlan(
  total: number,
  count: number,
  due: string,
  upfront: number,
) {
  const rest = total - upfront;
  return [
    ...(upfront > 0 ? [{ id: uid(), amount: upfront, due: today() }] : []),
    ...(rest > 0 ? createInstallments(rest, count, due) : []),
  ];
}
export function readTerms(f: FormData, base: number) {
  const plan = String(f.get("plan")),
    discount = Number(f.get("discount") || 0),
    tuition = base - discount,
    upfront =
      plan === "cash" && f.get("cashSettled") === "on"
        ? tuition
        : Number(f.get("upfront") || 0);
  if (
    !["cash", "installment"].includes(plan) ||
    ![base, discount, upfront].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    base < 1 ||
    tuition < 1 ||
    upfront > tuition
  )
    throw Error("مبلغ شهریه، تخفیف یا پیش‌پرداخت معتبر نیست.");
  const due = String(f.get("due") || "");
  let installments: Installment[] | undefined;
  if (plan === "installment") {
    const raw = String(f.get("installmentsJson") || "");
    installments = raw
      ? JSON.parse(raw)
      : makePlan(tuition, Number(f.get("installments")), due, upfront);
    if (
      !Array.isArray(installments) ||
      !installments.length ||
      installments.length > 61 ||
      installments.some(
        (i) =>
          !i.id ||
          !Number.isSafeInteger(i.amount) ||
          i.amount < 1 ||
          (!!i.due && !/^\d{4}-\d{2}-\d{2}$/.test(i.due)),
      ) ||
      new Set(installments.map((i) => i.id)).size !== installments.length ||
      installments.reduce((n, i) => n + i.amount, 0) !== tuition
    )
      throw Error("جمع اقساط باید دقیقاً برابر شهریه پس از تخفیف باشد.");
    installments = installments.sort((a, b) => a.due.localeCompare(b.due));
  }
  return {
    plan,
    discount,
    originalTuition: base,
    tuition,
    upfront,
    installments,
    due: plan === "installment" ? installments?.[0]?.due || due : "",
  };
}
export function PaymentTerms({
  base,
  student,
  cashPrice,
  onPlanChange,
}: {
  base: number;
  cashPrice?: number;
  student?: Student;
  onPlanChange?: (plan: string) => void;
}) {
  const [plan, setPlan] = useState(student?.plan || "installment");
  const [discount, setDiscount] = useState(student?.discount || 0);
  const [upfront, setUpfront] = useState(0);
  const [count, setCount] = useState(student?.installments?.length || 3);
  const [due, setDue] = useState(
    student?.installments?.[0]?.due || student?.due || "",
  );
  const [rows, setRows] = useState<Installment[] | undefined>(
    student?.installments,
  );
  const [error, setError] = useState("");
  const total = base - discount;
  return (
    <>
      <label className="field">
        <span>شیوه پرداخت</span>
        <select
          name="plan"
          value={plan}
          onChange={(e) => {
            setPlan(e.target.value);
            if (!student) {
              setDiscount(
                e.target.value === "cash"
                  ? Math.max(0, base - (cashPrice ?? base))
                  : 0,
              );
              setUpfront(0);
              setRows(undefined);
            }
            onPlanChange?.(e.target.value);
          }}
        >
          <option value="cash">نقدی</option>
          <option value="installment">اقساطی</option>
        </select>
      </label>
      <label className="field">
        <span>مبلغ تخفیف (تومان)</span>
        <input
          name="discount"
          type="number"
          min="0"
          max={Math.max(0, base - 1)}
          step="1"
          value={discount}
          onChange={(e) => {
            setDiscount(Number(e.target.value));
            setRows(undefined);
          }}
        />
      </label>
      <p className="form-note">
        شهریه اصلی: {num(base)} · تخفیف: {num(discount)} · قابل پرداخت:{" "}
        {num(total)} تومان
      </p>
      {!student && plan === "cash" && (
        <label className="check-line cash-confirm">
          <input type="checkbox" name="cashSettled" defaultChecked />
          تسویه شده؛ کل مبلغ دریافت شد
          <small>
            اگر هنوز پرداخت نکرده، تیک را بردارید تا مانده‌دار ثبت شود.
          </small>
        </label>
      )}
      {!student && plan !== "cash" && (
        <label className="field">
          <span>پیش‌پرداخت دریافت‌شده (تومان)</span>
          <input
            name="upfront"
            type="number"
            min="0"
            max={Math.max(0, total)}
            value={upfront}
            onChange={(e) => {
              setUpfront(Number(e.target.value));
              setRows(undefined);
            }}
          />
          <small>
            فقط مبلغی که واقعاً دریافت کرده‌اید؛ به دریافتی امروز اضافه می‌شود.
          </small>
        </label>
      )}
      <fieldset disabled={plan === "cash"} className="payment-schedule-fields">
        <div className="form-grid">
          <label className="field">
            <span>تعداد اقساط {upfront > 0 ? "پس از پیش‌پرداخت" : ""}</span>
            <input
              name="installments"
              type="number"
              min="1"
              max="60"
              value={count}
              onChange={(e) => {
                setCount(Number(e.target.value));
                setRows(undefined);
              }}
            />
          </label>
          <label className="field">
            <span>سررسید اولین قسط (اختیاری)</span>
            <PersianDateInput
              name="due"
              value={due}
              onChange={(v) => {
                setDue(v);
                setRows(undefined);
              }}
              label="سررسید اولین قسط (اختیاری)"
            />
          </label>
          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              try {
                setRows(makePlan(total, count, due, upfront));
                setError("");
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            تنظیم جدول اقساط
          </button>
        </div>
        {plan === "installment" && rows && (
          <>
            <input
              type="hidden"
              name="installmentsJson"
              value={JSON.stringify(rows)}
            />
            <p className="muted">
              مبلغ و سررسید هر ردیف قابل تغییر است؛ مجموع باید {num(total)}{" "}
              تومان بماند.
            </p>
            {rows.map((row, index) => (
              <div className="installment-row" key={row.id}>
                <b>قسط {num(index + 1)}</b>
                <input
                  aria-label={`مبلغ قسط ${index + 1}`}
                  type="number"
                  min="1"
                  value={row.amount}
                  onChange={(e) =>
                    setRows(
                      rows.map((r) =>
                        r.id === row.id
                          ? { ...r, amount: Number(e.target.value) }
                          : r,
                      ),
                    )
                  }
                />
                <PersianDateInput
                  label={`سررسید قسط ${index + 1}`}
                  value={row.due}
                  onChange={(value) =>
                    setRows(
                      rows.map((r) =>
                        r.id === row.id ? { ...r, due: value } : r,
                      ),
                    )
                  }
                />
              </div>
            ))}
          </>
        )}
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
