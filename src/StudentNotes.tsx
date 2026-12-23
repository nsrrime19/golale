import { type Student, type Transaction, dateFa, num } from "./model";
export function StudentNotes({ student }: { student: Student }) {
  return (
    <section className="student-notes" aria-label="توضیحات پرونده هنرجو">
      <h3>توضیحات هنرجو</h3>
      <p>{student.notes?.trim() || "توضیحی برای این هنرجو ثبت نشده است."}</p>
      <h3>مدارک و توضیحات تحویل</h3>
      <span className="badge neutral">
        {student.documentsReceived
          ? "مدارک تحویل شده"
          : "مدارک تحویل نشده / ناقص"}
      </span>
      <p>
        {student.documentsNotes?.trim() || "توضیحی برای مدارک ثبت نشده است."}
      </p>
    </section>
  );
}
export function StudentPaymentEntry({
  transaction: t,
}: {
  transaction: Transaction;
}) {
  return (
    <article className="student-payment-entry">
      <div className="price-row">
        <span>
          {dateFa(t.date)} · {t.method}
        </span>
        <b className={t.kind === "reversal" ? "negative" : "positive"}>
          {t.kind === "reversal" ? "برگشت: " : ""}
          {num(t.amount)} تومان
        </b>
      </div>
      <p>
        <strong>
          {t.kind === "reversal" ? "علت اصلاح / برگشت: " : "توضیحات پرداخت: "}
        </strong>
        {t.note?.trim() || "توضیحی ثبت نشده است."}
      </p>
    </article>
  );
}
