import {
  type Data,
  type Student,
  paid,
  balance,
  num,
  dateFa,
  scheduleLabel,
} from "./model";
import { installmentStatus } from "./records";
export function EnrollmentReceipt({
  data,
  student,
  agreement = false,
}: {
  data: Data;
  student: Student;
  agreement?: boolean;
}) {
  const course = data.courses.find((c) => c.id === student.courseId),
    classroom = data.classes.find((c) => c.id === student.classId);
  return (
    <article className="receipt enrollment-receipt">
      <h1>آموزشگاه گلاله</h1>
      <h2>{agreement ? "تعهد و برنامه اقساط" : "رسید ثبت‌نام هنرجو"}</h2>
      <small>
        شماره پرونده: {student.id} · تاریخ ثبت‌نام: {dateFa(student.joined)}
      </small>
      <div className="profile-info">
        <span>
          هنرجو<b>{student.name}</b>
        </span>
        <span>
          نام پدر<b>{student.fatherName || "—"}</b>
        </span>
        <span>
          کد ملی<b>{student.nationalId}</b>
        </span>
        <span>
          دوره آموزشی<b>{course?.name || "—"}</b>
        </span>
        <span>
          کلاس<b>{classroom?.name || "تعیین نشده"}</b>
        </span>
        <span>
          برنامه برگزاری
          <b>
            {classroom
              ? scheduleLabel(classroom)
              : "پس از تعیین کلاس اعلام می‌شود"}
          </b>
        </span>
        <span>
          شهریه اصلی
          <b>{num(student.originalTuition ?? student.tuition)} تومان</b>
        </span>
        <span>
          تخفیف<b>{num(student.discount || 0)} تومان</b>
        </span>
        <span>
          شهریه نهایی<b>{num(student.tuition)} تومان</b>
        </span>
        <span>
          پرداخت واقعی ثبت‌شده<b>{num(paid(data, student.id))} تومان</b>
        </span>
        <span>
          مانده<b>{num(balance(data, student))} تومان</b>
        </span>
      </div>
      {agreement && (
        <>
          <table>
            <thead>
              <tr>
                <th>قسط</th>
                <th>سررسید</th>
                <th>مبلغ (تومان)</th>
                <th>پرداخت شده</th>
                <th>مانده</th>
              </tr>
            </thead>
            <tbody>
              {installmentStatus(data, student).map((i, index) => (
                <tr key={i.id}>
                  <td>{num(index + 1)}</td>
                  <td>{dateFa(i.due)}</td>
                  <td>{num(i.amount)}</td>
                  <td>{num(i.paid)}</td>
                  <td>{num(i.remaining)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            اینجانب {student.name} برنامهٔ پرداخت فوق را مطالعه و تأیید می‌کنم.
          </p>
        </>
      )}
      <p className="signature-line">
        امضای هنرجو / ولی: ...........................　 مهر و امضای آموزشگاه:
        ...........................
      </p>
      <button className="btn primary full" onClick={() => window.print()}>
        چاپ / ذخیره PDF
      </button>
    </article>
  );
}
