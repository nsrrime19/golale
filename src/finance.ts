import {
  type Data,
  type Transaction,
  effectiveAmount,
  uid,
  today,
} from "./model";
import { isoToJalali, jalaliToIso, jalaaliMonthLength } from "./dates";
export function monthRange(date: string) {
  const { jy, jm } = isoToJalali(date);
  return {
    from: jalaliToIso(jy, jm, 1),
    to: jalaliToIso(jy, jm, jalaaliMonthLength(jy, jm)),
  };
}
export function cashbook(d: Data, from: string, to: string) {
  const delta = (t: Transaction) => {
    const original =
      t.kind === "reversal"
        ? d.transactions.find((x) => x.id === t.reverses)!
        : t;
    const sign = t.kind === "reversal" ? -1 : 1;
    return {
      income: original.kind === "income" ? t.amount * sign : 0,
      out: original.kind === "income" ? 0 : t.amount * sign,
    };
  };
  let opening = 0,
    income = 0,
    out = 0;
  for (const t of d.transactions) {
    const value = delta(t);
    if (t.date < from) opening += value.income - value.out;
    else if (t.date <= to) {
      income += value.income;
      out += value.out;
    }
  }
  return {
    opening,
    income,
    out,
    movement: income - out,
    closing: opening + income - out,
  };
}
export function reversePayment(
  d: Data,
  id: string,
  amount: number,
  reason: string,
  date = today(),
): Data {
  const original = d.transactions.find(
    (t) => t.id === id && t.kind !== "reversal",
  );
  if (
    !original ||
    !Number.isSafeInteger(amount) ||
    amount < 1 ||
    amount > effectiveAmount(d, original) ||
    !reason.trim() ||
    date < original.date ||
    date > today()
  )
    throw Error("مبلغ برگشت، تاریخ یا علت اصلاح معتبر نیست.");
  return {
    ...d,
    transactions: [
      ...d.transactions,
      {
        id: uid(),
        kind: "reversal",
        reverses: id,
        studentId: original.studentId,
        teacherId: original.teacherId,
        amount,
        date,
        note: reason.trim(),
        method: original.method,
      },
    ],
  };
}
export function cancelEnrollment(d: Data, id: string, reason: string): Data {
  const student = d.students.find((s) => s.id === id);
  if (!student || student.deleted || !reason.trim())
    throw Error("پرونده یا علت حذف معتبر نیست.");
  let result = d;
  for (const receipt of d.transactions.filter(
    (t) => t.kind === "income" && t.studentId === id,
  )) {
    const remaining = effectiveAmount(result, receipt);
    if (remaining)
      result = reversePayment(
        result,
        receipt.id,
        remaining,
        `لغو ثبت‌نام ${student.name}: ${reason}`,
        today(),
      );
  }
  return {
    ...result,
    students: result.students.map((s) =>
      s.id === id ? { ...s, deleted: true } : s,
    ),
  };
}

export function cashFlow(d: Data, t: Transaction) {
  const original =
    t.kind === "reversal"
      ? d.transactions.find((x) => x.id === t.reverses)!
      : t;
  return (
    t.amount *
    (original.kind === "income" ? 1 : -1) *
    (t.kind === "reversal" ? -1 : 1)
  );
}
