import {
  type Data,
  type Student,
  paid,
  balance,
  uid,
  today,
  effectiveAmount,
} from "./model";
import { isoToJalali, jalaliToIso, jalaaliMonthLength } from "./dates";
export type Installment = { id: string; amount: number; due: string };
export function createInstallments(
  total: number,
  count: number,
  first: string,
): Installment[] {
  if (
    !Number.isSafeInteger(total) ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 60 ||
    total < count ||
    (!!first && !/^\d{4}-\d{2}-\d{2}$/.test(first))
  )
    throw new Error("مبلغ، تعداد اقساط (۱ تا ۶۰) و سررسید اول را بررسی کنید.");
  if (!first)
    return Array.from({ length: count }, (_, i) => ({
      id: uid(),
      amount: Math.floor(total / count) + (i < total % count ? 1 : 0),
      due: "",
    }));
  const parsed = new Date(first + "T12:00:00Z");
  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== first
  )
    throw new Error("سررسید معتبر وارد کنید.");
  const { jy, jm, jd } = isoToJalali(first);
  return Array.from({ length: count }, (_, i) => {
    const month = jm - 1 + i;
    const year = jy + Math.floor(month / 12);
    const m = (month % 12) + 1;
    return {
      id: uid(),
      amount: Math.floor(total / count) + (i < total % count ? 1 : 0),
      due: jalaliToIso(year, m, Math.min(jd, jalaaliMonthLength(year, m))),
    };
  });
}
export function installmentStatus(d: Data, s: Student) {
  const list = s.installments || [];
  const receipts = d.transactions.filter(
    (t) => t.kind === "income" && t.studentId === s.id,
  );
  let unassigned = receipts
    .filter((t) => !t.installmentId)
    .reduce((sum, t) => sum + effectiveAmount(d, t), 0);
  return list.map((item) => {
    const direct = receipts
      .filter((t) => t.installmentId === item.id)
      .reduce((sum, t) => sum + effectiveAmount(d, t), 0);
    const allocation = Math.min(Math.max(0, item.amount - direct), unassigned);
    unassigned -= allocation;
    return {
      ...item,
      paid: direct + allocation,
      remaining: Math.max(0, item.amount - direct - allocation),
    };
  });
}
export function recordInstallment(
  d: Data,
  studentId: string,
  installmentId: string,
  date: string,
  method: string,
): Data {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date + "T12:00:00Z")) ||
    date > today()
  )
    throw new Error("تاریخ پرداخت باید امروز یا قبل از آن باشد.");
  const student = d.students.find((s) => s.id === studentId && !s.deleted);
  if (!student) throw new Error("هنرجو پیدا نشد.");
  const item = installmentStatus(d, student).find(
    (i) => i.id === installmentId,
  );
  if (!item || !item.remaining || item.remaining > balance(d, student))
    throw new Error("این قسط قبلاً پرداخت شده یا مبلغ آن معتبر نیست.");
  return {
    ...d,
    transactions: [
      ...d.transactions,
      {
        id: uid(),
        kind: "income",
        studentId,
        teacherId: "",
        installmentId,
        amount: item.remaining,
        date,
        method,
        note: `پرداخت قسط ${student.installments!.findIndex((i) => i.id === installmentId) + 1}`,
      },
    ],
  };
}
export function editStudent(d: Data, next: Student): Data {
  if (next.tuition < paid(d, next.id))
    throw new Error("شهریه نمی‌تواند از پرداخت‌های ثبت‌شده کمتر باشد.");
  if (
    d.students.some(
      (s) =>
        s.id !== next.id &&
        !s.deleted &&
        s.nationalId === next.nationalId &&
        s.courseId === next.courseId,
    )
  )
    throw new Error("این هنرجو قبلاً در این رشته ثبت شده است.");
  return {
    ...d,
    students: d.students.map((s) => (s.id === next.id ? next : s)),
  };
}
// Soft deletion preserves all receipts, class links, attendance and financial totals.
export function deleteRecord(
  d: Data,
  kind: "student" | "teacher",
  id: string,
): Data {
  if (kind === "teacher" && d.classes.some((c) => c.teacherId === id))
    throw new Error(
      "ابتدا استاد کلاس‌های مرتبط را از بخش ویرایش کلاس تغییر دهید.",
    );
  return kind === "student"
    ? {
        ...d,
        students: d.students.map((s) =>
          s.id === id ? { ...s, deleted: true } : s,
        ),
      }
    : {
        ...d,
        teachers: d.teachers.map((t) =>
          t.id === id ? { ...t, deleted: true } : t,
        ),
      };
}
export function nextDue(d: Data, s: Student) {
  return s.installments?.length
    ? installmentStatus(d, s).find((i) => i.remaining > 0 && i.due)?.due || ""
    : s.due;
}
