import { ClassRoster } from "./ClassRoster";
import { updateClassroom } from "./classrooms";
import { ClassRegister } from "./ClassRegister";
import { PaymentTerms, readTerms } from "./PaymentTerms";
import { EnrollmentReceipt } from "./EnrollmentReceipt";
import { AcademyCalendar, ClassNotes, weekdayFor } from "./AcademyCalendar";
import { Cashbooks, ReversalForm, CancellationForm } from "./FinancePanels";
import {
  cancelEnrollment,
  reversePayment,
  cashbook,
  cashFlow,
} from "./finance";
import {
  DocumentsSettings,
  prepareDocuments,
  windowsDocuments,
} from "./Documents";
import { RecordEditor } from "./RecordEditor";
import { InstallmentPanel, InstallmentPayment } from "./InstallmentPanel";
import {
  installmentStatus,
  recordInstallment,
  editStudent,
  deleteRecord,
  nextDue,
} from "./records";
import { BiometricGate, BiometricSettings } from "./BiometricLock";
import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Wallet,
  ChartNoAxesCombined,
  Settings,
  Plus,
  ArrowUpLeft,
  ArrowDownLeft,
  ChevronLeft,
  ChevronRight,
  Search,
  Bell,
  Download,
  X,
  Check,
  ArrowUpRight,
  Clock,
  MoreHorizontal,
  Flower2,
  ShieldCheck,
  HardDrive,
  Upload,
  Trash2,
  Receipt,
  Menu,
  Printer,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Contact,
  SlidersHorizontal,
} from "lucide-react";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/500.css";
import "@fontsource/vazirmatn/600.css";
import "@fontsource/vazirmatn/700.css";
import "@fontsource/vazirmatn/800.css";
import {
  type Data,
  type Student,
  classSlot,
  scheduleLabel,
  effectiveAmount,
  today,
  uid,
  num,
  dateFa,
  demoData,
  emptyData,
  paid,
  balance,
  totals,
  validData,
  parseData,
  weekdays,
  validClassDays,
  classesOverlap,
} from "./model";
import "./style.css";
import "./theme.css";
import { Dashboard } from "./Dashboard";
import { CloudPanel } from "./cloud/CloudPanel";
import { useCloudSync } from "./cloud/useCloudSync";
import { fingerprint } from "./cloud/sync";
import { NotificationSettings } from "./NotificationSettings";
import { PersianDateInput } from "./PersianDateInput";
import { TeacherProfile } from "./TeacherProfile";
import { teacherClasses } from "./teacherProgress";
import { WeekdayPicker } from "./WeekdayPicker";
import { isTauri } from "@tauri-apps/api/core";
import { createRepository, type Repository } from "./platform/storage";
import { saveFile, restoreFile, confirmAction } from "./platform/files";
const nav = [
  ["dashboard", "خانه آموزشگاه", LayoutDashboard],
  ["students", "هنرجویان", Users],
  ["courses", "رشته‌ها و دوره‌ها", BookOpen],
  ["classes", "کلاس‌ها و برنامه‌ها", CalendarDays],
  ["teachers", "استادها", GraduationCap],
  ["attendance", "حضور و غیاب", ClipboardCheck],
  ["finance", "امور مالی", Wallet],
  ["reports", "گزارش‌ها", ChartNoAxesCombined],
  ["calendar", "تقویم آموزشگاه", CalendarDays],
] as const;
const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <label className="field">
    <span>{label}</span>
    {children}
  </label>
);

function App({
  initialData,
  repository,
}: {
  initialData: Data;
  repository: Repository;
}) {
  const [data, setData] = useState<Data>(initialData),
    [registrationCourse, setRegistrationCourse] = useState(""),
    [registrationPlan, setRegistrationPlan] = useState("installment"),
    [classNotesId, setClassNotesId] = useState(""),
    [reversalId, setReversalId] = useState(""),
    [installmentId, setInstallmentId] = useState(""),
    [editingClassId, setEditingClassId] = useState(""),
    [teacherProfileId, setTeacherProfileId] = useState(""),
    [page, setPage] = useState("dashboard"),
    [query, setQuery] = useState(""),
    [modal, setModal] = useState(""),
    [selected, setSelected] = useState<Student | null>(null),
    [toast, setToast] = useState(""),
    [error, setError] = useState(""),
    [storageError, setStorageError] = useState(false),
    [mobile, setMobile] = useState(false),
    [notice, setNotice] = useState(false),
    [classFilter, setClassFilter] = useState(""),
    [sessionDate, setSessionDate] = useState(today()),
    [marks, setMarks] = useState<Record<string, string>>({}),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  const restoreRef = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const currentData = useRef(data);
  currentData.current = data;
  const currentModal = useRef(modal);
  currentModal.current = modal;
  const [busy, setBusy] = useState(false);
  const native = isTauri();
  const money = (n: number) => (
    <>
      {num(n)} <small>تومان</small>
    </>
  );
  const notify = (s: string) => {
    setToast(s);
    setTimeout(() => setToast(""), 4000);
  };
  const persist = async (d: Data) => {
    if (saving.current) {
      notify("ذخیره‌سازی قبلی در حال انجام است؛ کمی صبر کنید.");
      return false;
    }
    if (!validData(d)) {
      setError(
        "اطلاعات معتبر نیست؛ مبلغ‌ها و ارتباط رشته، کلاس و هنرجو را بررسی کنید.",
      );
      notify("اطلاعات ذخیره نشد؛ ورودی‌ها را بررسی کنید.");
      return false;
    }
    saving.current = true;
    setBusy(true);
    try {
      await repository.save(d);
      currentData.current = d;
      setData(d);
      setStorageError(false);
      return true;
    } catch {
      setStorageError(true);
      setError(
        "ذخیره‌سازی انجام نشد. فضای دستگاه را بررسی و از اطلاعات پشتیبان بگیرید.",
      );
      notify("ذخیره‌سازی انجام نشد؛ از اطلاعات موجود پشتیبان بگیرید.");
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  const cloudSync = useCloudSync(data, async (next, expectedHash) => {
    const previous = currentData.current;
    const actualHash = await fingerprint(previous);
    if (
      saving.current ||
      currentModal.current ||
      currentData.current !== previous ||
      actualHash !== expectedHash
    )
      throw new Error("Local data changed during sync");
    if (!(await persist(next))) throw new Error("Local save failed");
  });
  const backPages = useRef<string[]>([]);
  const backBusy = useRef(false);
  useEffect(() => {
    const onBack = (event: Event) => {
      if (!modal && !mobile && !notice && page === "dashboard") return;
      event.preventDefault();
      if (backBusy.current) return;
      if (modal) {
        const hasForm = Boolean(document.querySelector(".modal form"));
        backBusy.current = true;
        void (async () => {
          try {
            if (
              !hasForm ||
              (await confirmAction(
                "فرم بسته شود؟ تغییرات ثبت‌نشده ذخیره نخواهند شد.",
              ))
            ) {
              setModal("");
              setError("");
            }
          } finally {
            backBusy.current = false;
          }
        })();
      } else if (mobile) setMobile(false);
      else if (notice) setNotice(false);
      else {
        setPage(backPages.current.pop() || "dashboard");
        setQuery("");
        setSelected(null);
        setToast("");
      }
    };
    window.addEventListener("golale:back", onBack);
    return () => window.removeEventListener("golale:back", onBack);
  }, [page, modal, mobile, notice]);
  const go = (p: string) => {
    if (p !== page) {
      if (p === "dashboard") backPages.current = [];
      else backPages.current = [...backPages.current.slice(-39), page];
    }
    setPage(p);
    setQuery("");
    setMobile(false);
    setModal("");
    setSelected(null);
    setNotice(false);
    setToast("");
  };
  const [catalogView, setCatalogView] = useState("cards");
  const [reuseStudent, setReuseStudent] = useState("");
  const open = (m: string) => {
    if (m === "student") {
      setRegistrationCourse("");
      setReuseStudent("");
      setRegistrationPlan("installment");
    }
    if (m !== "editclass") setEditingClassId("");
    setError("");
    setModal(m);
  };
  const activeStudents = data.students.filter((s) => !s.deleted);
  const activeTeachers = data.teachers.filter((t) => !t.deleted);
  const stat = totals(data),
    course = (id: string) => data.courses.find((c) => c.id === id),
    teacher = (id: string) => data.teachers.find((t) => t.id === id),
    student = (id: string) => data.students.find((s) => s.id === id);
  const debts = activeStudents.filter((s) => balance(data, s) > 0),
    overdue = debts.filter(
      (s) => nextDue(data, s) && nextDue(data, s) <= today(),
    );
  const editingClass = data.classes.find((c) => c.id === editingClassId);
  const filteredStudents = activeStudents.filter((s) =>
    [s.name, s.phone, s.nationalId, course(s.courseId)?.name || ""].some((v) =>
      v.includes(query),
    ),
  );
  const filteredTransactions = data.transactions.filter(
    (t) => (!from || t.date >= from) && (!to || t.date <= to),
  );
  async function download(blob: Blob, name: string) {
    try {
      return await saveFile(blob, name);
    } catch {
      notify("ذخیره فایل انجام نشد؛ دسترسی و فضای دستگاه را بررسی کنید.");
      return false;
    }
  }
  async function restoreBackup(raw: string) {
    if (raw.length > 10000000) throw new Error("Backup too large");
    const d = parseData(JSON.parse(raw));
    if (
      await confirmAction(
        "اطلاعات فایل جایگزین داده‌های فعلی شود؟ اگر اتصال آنلاین فعال باشد، تغییرات همگام خواهد شد. ابتدا پشتیبان بگیرید.",
      )
    ) {
      if (await persist(d)) notify("اطلاعات بازیابی شد");
    }
  }
  async function excel() {
    try {
      const { default: writeXlsxFile } =
        await import("write-excel-file/browser");
      const sheets: import("write-excel-file/browser").Sheet<Blob>[] = [];
      const add = (name: string, rows: (string | number)[][]) => {
        sheets.push({
          sheet: name,
          rightToLeft: true,
          columns: rows[0].map(() => ({ width: 24 })),
          data: rows.map((row, i) =>
            row.map((value) =>
              typeof value === "number"
                ? { value, type: Number }
                : {
                    value,
                    type: String,
                    ...(i === 0
                      ? {
                          fontWeight: "bold" as const,
                          color: "#FFFFFF",
                          backgroundColor: "#245646",
                        }
                      : {}),
                  },
            ),
          ),
        });
      };
      add("هنرجویان", [
        [
          "نام و نام خانوادگی",
          "کد ملی",
          "تلفن",
          "رشته",
          "شهریه توافقی (تومان)",
          "پرداخت‌شده",
          "مانده",
        ],
        ...activeStudents.map((s) => [
          s.name,
          s.nationalId,
          s.phone,
          course(s.courseId)?.name || "",
          s.tuition,
          paid(data, s.id),
          balance(data, s),
        ]),
      ]);
      add("تراکنش‌ها", [
        ["تاریخ", "نوع", "شخص", "مبلغ (تومان)", "توضیح"],
        ...filteredTransactions.map((t) => [
          dateFa(t.date),
          t.kind === "income"
            ? "دریافت"
            : t.kind === "teacher"
              ? "پرداخت استاد"
              : t.kind === "reversal"
                ? "برگشت / اصلاح"
                : "هزینه",
          student(t.studentId)?.name ||
            teacher(t.teacherId)?.name ||
            "آموزشگاه",
          cashFlow(data, t),
          t.note,
        ]),
      ]);
      add("حضور و غیاب", [
        ["تاریخ", "کلاس", "هنرجو", "وضعیت"],
        ...data.sessions.flatMap((s) =>
          Object.entries(s.marks).map(([id, status]) => [
            dateFa(s.date),
            data.classes.find((c) => c.id === s.classId)?.name || "",
            student(id)?.name || "",
            status,
          ]),
        ),
      ]);
      const saved = await download(
        await writeXlsxFile(sheets, {
          fontFamily: "Arial",
          worker: false,
        }).toBlob(),
        `golale-${today()}.xlsx`,
      );
      if (saved) notify("فایل اکسل ذخیره شد");
    } catch {
      notify("ساخت فایل اکسل با خطا روبه‌رو شد");
    }
  }
  async function saveForm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) || "").trim();
    const amount = (k: string) => Number(get(k));
    const d = structuredClone(data);
    const id = uid();
    if (modal === "student") {
      const c = course(get("courseId"));
      if (!c) {
        setError("ابتدا یک رشته تعریف کنید.");
        return;
      }
      const nationalId = get("nationalId").replace(/[۰-۹]/g, (x) =>
        String("۰۱۲۳۴۵۶۷۸۹".indexOf(x)),
      );
      const phone = get("phone").replace(/[۰-۹]/g, (x) =>
        String("۰۱۲۳۴۵۶۷۸۹".indexOf(x)),
      );
      if (!/^\d{10}$/.test(nationalId)) {
        setError("کد ملی باید ۱۰ رقم باشد.");
        return;
      }
      if (!/^09\d{9}$/.test(phone)) {
        setError("شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.");
        return;
      }
      if (
        d.students.some(
          (s) =>
            !s.deleted && s.nationalId === nationalId && s.courseId === c.id,
        )
      ) {
        setError("این هنرجو قبلاً در این دوره ثبت‌نام شده است.");
        return;
      }
      if (
        get("classId") &&
        !d.classes.some(
          (cl) => cl.id === get("classId") && cl.courseId === c.id,
        )
      ) {
        setError("کلاس انتخاب‌شده به این رشته تعلق ندارد.");
        return;
      }
      let terms;
      try {
        terms = readTerms(f, c.installment);
      } catch (e) {
        setError((e as Error).message);
        return;
      }
      if (get("birthDate") && get("birthDate") > today()) {
        setError("تاریخ تولد نمی‌تواند در آینده باشد.");
        return;
      }
      if (get("receivedDate") > today()) {
        setError("تاریخ دریافت نمی‌تواند در آینده باشد.");
        return;
      }
      const { upfront, ...contract } = terms;
      d.students.push({
        ...contract,
        fatherName: get("fatherName"),
        birthDate: get("birthDate"),
        issuancePlace: get("issuancePlace"),
        documentsReceived: f.get("documentsReceived") === "on",
        id,
        name: get("name"),
        nationalId,
        phone,
        courseId: c.id,
        classId: get("classId"),
        joined: today(),
        notes: get("notes"),
      });
      if (upfront > 0)
        d.transactions.push({
          id: uid(),
          kind: "income",
          studentId: id,
          teacherId: "",
          amount: upfront,
          date: get("receivedDate") || today(),
          note: "دریافت شهریه هنگام ثبت‌نام",
          method: "ثبت هنگام ثبت‌نام",
        });
    } else if (modal === "assignment") {
      const s = d.students.find((s) => s.id === selected?.id);
      if (!s) return;
      const cl = d.classes.find((c) => c.id === get("classId"));
      if (cl && cl.courseId !== s.courseId) {
        setError("رشته کلاس با رشته هنرجو مطابقت ندارد.");
        return;
      }
      s.classId = get("classId");
      setSelected(s);
    } else if (modal === "course") {
      if (amount("installment") < amount("cash")) {
        setError("شهریه اقساطی نباید از شهریه نقدی کمتر باشد.");
        return;
      }
      d.courses.push({
        id,
        name: get("name"),
        cash: amount("cash"),
        installment: amount("installment"),
        sessions: amount("sessions"),
        color: ["peach", "purple", "blue", "pink"][d.courses.length % 4],
      });
    } else if (modal === "teacher") {
      d.teachers.push({
        id,
        name: get("name"),
        phone: get("phone"),
        specialty: get("specialty"),
        nationalId: get("nationalId"),
        email: get("email"),
        address: get("address"),
        notes: get("notes"),
      });
    } else if (modal === "class" || modal === "editclass") {
      const days = f.getAll("days").map(String);
      if (!validClassDays(days)) {
        setError("حداقل یک روز از روزهای هفته را انتخاب کنید.");
        return;
      }
      const orderedDays = weekdays.filter((day) => days.includes(day));
      if (get("finish") && get("finish") < get("start")) {
        setError("تاریخ پایان دوره نباید قبل از شروع باشد.");
        return;
      }
      if (modal === "editclass" && !editingClass) {
        setError("کلاس مورد نظر پیدا نشد.");
        return;
      }
      const slots = orderedDays.map((day) => {
        const index = weekdays.indexOf(day);
        return {
          day,
          time: (get(`slot-time-${index}`) || get("time")).slice(0, 5),
          end: (get(`slot-end-${index}`) || get("end")).slice(0, 5),
        };
      });
      if (
        slots.some((slot) => !slot.time || !slot.end || slot.time >= slot.end)
      ) {
        setError("ساعت پایان هر روز باید بعد از ساعت شروع همان روز باشد.");
        return;
      }
      const classroom = {
        slots,
        notes: get("notes"),
        finish: get("finish"),
        makeups: editingClass?.makeups,
        id: modal === "editclass" ? editingClassId : id,
        name: get("name"),
        courseId: get("courseId"),
        teacherId: get("teacherId"),
        days: orderedDays,
        time: slots[0].time,
        end: slots[0].end,
        start: get("start"),
        sessions: amount("sessions"),
      };
      if (
        modal === "class" &&
        d.classes.some(
          (c) => c.id !== classroom.id && classesOverlap(c, classroom),
        )
      ) {
        setError(
          "این استاد در یکی از روزهای انتخاب‌شده، در همین ساعت کلاس دیگری دارد.",
        );
        return;
      }
      if (modal === "editclass") {
        try {
          d.classes = updateClassroom(d, classroom).classes;
        } catch (e) {
          setError((e as Error).message);
          return;
        }
      } else d.classes.push(classroom);
    } else if (["payment", "expense", "teacherpay"].includes(modal)) {
      if (!get("date") || get("date") > today()) {
        setError("تاریخ پرداخت باید امروز یا قبل از آن باشد.");
        return;
      }
      const a = amount("amount");
      if (!Number.isSafeInteger(a) || a <= 0) {
        setError("مبلغ باید عدد صحیح و بیشتر از صفر باشد.");
        return;
      }
      if (modal === "payment") {
        const s = student(get("studentId"));
        if (!s || a > balance(d, s)) {
          setError("مبلغ از مانده شهریه بیشتر است یا هنرجویی انتخاب نشده.");
          return;
        }
      }
      d.transactions.push({
        id,
        kind:
          modal === "payment"
            ? "income"
            : modal === "expense"
              ? "expense"
              : "teacher",
        studentId: get("studentId"),
        teacherId: get("teacherId"),
        amount: a,
        date: get("date"),
        note: get("note"),
        method: get("method"),
      });
    }
    if (await persist(d)) {
      if (modal === "student") {
        const registered = d.students.find((s) => s.id === id)!;
        setSelected(registered);
        setModal("enrollmentreceipt");
        try {
          await prepareDocuments(registered.id, registered.name);
        } catch {
          notify(
            "ثبت‌نام ذخیره شد؛ پوشه مدارک ساخته نشد. مسیر را بررسی و از پرونده دوباره تلاش کنید.",
          );
          return;
        }
      } else setModal("");
      notify("اطلاعات با موفقیت ذخیره شد");
    }
  }
  async function removeRecord(kind: "student" | "teacher", id: string) {
    if (saving.current) return;
    if (kind === "student") {
      setModal("cancelenrollment");
      return;
    }
    if (
      !(await confirmAction(
        "این پرونده از فهرست حذف شود؟ سوابق پرداخت و حضور و غیاب حفظ می‌شوند و حذف پرونده دریافتی‌های قبلی را تغییر نمی‌دهد.",
      ))
    )
      return;
    try {
      const next = deleteRecord(currentData.current, kind, id);
      if (await persist(next)) {
        setModal("");
        setSelected(null);
        notify("پرونده از فهرست حذف شد");
      }
    } catch (e) {
      notify((e as Error).message);
    }
  }
  const input = (
    name: string,
    type = "text",
    required = true,
    placeholder = "",
  ) =>
    type === "date" ? (
      <PersianDateInput name={name} required={required} />
    ) : (
      <input
        name={name}
        defaultValue={
          modal === "student" &&
          reuseStudent &&
          [
            "name",
            "fatherName",
            "nationalId",
            "phone",
            "issuancePlace",
          ].includes(name)
            ? String(
                (data.students.find((s) => s.id === reuseStudent) as any)?.[
                  name
                ] || "",
              )
            : undefined
        }
        type={type}
        required={required}
        placeholder={placeholder}
        min={type === "number" ? 1 : undefined}
        step={type === "number" ? 1 : undefined}
      />
    );
  const courseSelect = (
    <select
      name="courseId"
      required
      value={registrationCourse}
      onChange={(e) => setRegistrationCourse(e.target.value)}
    >
      <option value="" disabled>
        انتخاب رشته
      </option>
      {data.courses.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
  const title = nav.find((n) => n[0] === page)?.[1] || "تنظیمات";
  function StudentTable({
    list = filteredStudents,
    compact = false,
  }: {
    list?: Student[];
    compact?: boolean;
  }) {
    return (
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>هنرجو</th>
              <th>رشته / دوره</th>
              <th>شهریه کل</th>
              <th>پرداخت‌شده</th>
              <th>وضعیت پرداخت</th>
              {!compact && <th>مانده شهریه</th>}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.map((s, i) => (
              <tr
                key={s.id}
                onClick={() => {
                  setSelected(s);
                  open("profile");
                }}
              >
                <td>
                  <div className="person">
                    <span className={`avatar av${i % 4}`}>
                      {s.name
                        .split(" ")
                        .map((x) => x[0])
                        .slice(0, 2)
                        .join(" ")}
                    </span>
                    <div>
                      <b>{s.name}</b>
                      <small>{s.phone || "اطلاعات نمایشی"}</small>
                      <small
                        className={
                          s.documentsReceived ? "positive" : "negative"
                        }
                      >
                        {s.documentsReceived ? "مدارک تحویل شده" : "مدارک ناقص"}
                      </small>
                    </div>
                  </div>
                </td>
                <td>
                  <span
                    className={
                      "course-label " + (course(s.courseId)?.color || "")
                    }
                  >
                    {course(s.courseId)?.name}
                  </span>
                </td>
                <td>{num(s.tuition)}</td>
                <td>{num(paid(data, s.id))}</td>
                <td>
                  <span
                    className={
                      "badge " +
                      (balance(data, s) === 0
                        ? "success"
                        : nextDue(data, s) && nextDue(data, s) <= today()
                          ? "warning"
                          : "neutral")
                    }
                  >
                    <i />
                    {balance(data, s) === 0
                      ? "تسویه شده"
                      : s.plan === "installment"
                        ? "اقساطی"
                        : "مانده‌دار"}
                  </span>
                </td>
                {!compact && <td>{num(balance(data, s))}</td>}
                <td>
                  <button className="icon-btn" aria-label={"پرونده " + s.name}>
                    <ChevronLeft size={17} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && (
          <Empty
            text="هنرجویی پیدا نشد"
            detail="هنرجوی جدید اضافه کنید یا عبارت جست‌وجو را تغییر دهید."
          />
        )}
      </div>
    );
  }
  function Transactions() {
    return (
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>تراکنش</th>
              <th>طرف حساب</th>
              <th>تاریخ</th>
              <th>مبلغ (تومان)</th>
              <th>روش پرداخت</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {[...filteredTransactions].reverse().map((t) => (
              <tr key={t.id}>
                <td>
                  <div className="person">
                    <span
                      className={
                        "tx-icon " + (t.kind === "income" ? "green" : "rose")
                      }
                    >
                      {t.kind === "income" ? (
                        <ArrowDownLeft size={18} />
                      ) : (
                        <ArrowUpRight size={18} />
                      )}
                    </span>
                    <div>
                      <b>{t.note || "بدون توضیح"}</b>
                      <small>
                        {t.kind === "income"
                          ? "دریافت شهریه"
                          : t.kind === "teacher"
                            ? "پرداخت به استاد"
                            : t.kind === "reversal"
                              ? "برگشت / اصلاح با حفظ رسید"
                              : "هزینه آموزشگاه"}
                      </small>
                    </div>
                  </div>
                </td>
                <td>
                  {student(t.studentId)?.name ||
                    teacher(t.teacherId)?.name ||
                    "آموزشگاه"}
                </td>
                <td>{dateFa(t.date)}</td>
                <td
                  className={cashFlow(data, t) >= 0 ? "positive" : "negative"}
                >
                  {cashFlow(data, t) >= 0 ? "+" : "−"} {num(t.amount)}
                </td>
                <td>{t.method}</td>
                <td>
                  <button
                    className="icon-btn"
                    title="چاپ رسید"
                    onClick={() => {
                      setModal("receipt:" + t.id);
                    }}
                  >
                    <Printer size={16} />
                  </button>
                  {t.kind !== "reversal" && effectiveAmount(data, t) > 0 && (
                    <button
                      className="text-btn"
                      onClick={() => {
                        setReversalId(t.id);
                        open("reversal");
                      }}
                    >
                      اصلاح / برگشت
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filteredTransactions.length && (
          <Empty text="تراکنشی در این بازه نیست" />
        )}
      </div>
    );
  }
  function StatCards() {
    return (
      <div className="stats">
        <Stat
          title="مجموع دریافتی‌ها"
          value={money(stat.income)}
          icon={<Wallet />}
          note="شهریه‌های دریافت‌شده"
          color="green"
        />
        <Stat
          title="مانده شهریه هنرجویان"
          value={money(stat.debt)}
          icon={<Receipt />}
          note={`${num(debts.length)} هنرجو دارای مانده حساب`}
          color="orange"
        />
        <Stat
          title="مجموع پرداخت‌ها و هزینه‌ها"
          value={money(stat.teacher + stat.expense)}
          icon={<ArrowUpRight />}
          note="حق‌التدریس و هزینه‌های آموزشگاه"
          color="purple"
        />
        <Stat
          title="خالص موجودی"
          value={money(stat.net)}
          icon={<ChartNoAxesCombined />}
          note="دریافتی منهای پرداخت‌ها"
          color="blue"
        />
      </div>
    );
  }
  return (
    <div className="app-shell">
      <aside className={"sidebar " + (mobile ? "mobile-open" : "")}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            go("dashboard");
          }}
        >
          <span className="brand-mark">
            <img
              src={new URL("../assets/golale-icon.svg", import.meta.url).href}
              alt=""
              width="44"
              height="44"
            />
          </span>
          <div>
            <strong>گلاله</strong>
            <small>مدیریت هوشمند آموزشگاه</small>
          </div>
        </a>
        <div className="workspace">
          <span className="workspace-icon">
            <GraduationCap size={22} />
          </span>
          <div>
            <b>آموزشگاه من</b>
            <small>پنل مدیریت آموزشگاه</small>
          </div>
          <ChevronLeft size={15} />
        </div>
        <div className="nav-label">میز کار شما</div>
        <nav>
          {nav.map(([id, label, Icon]) => (
            <button
              key={id}
              className={page === id ? "active" : ""}
              onClick={() => go(id)}
            >
              <Icon size={20} />
              <span>{label}</span>
              {id === "students" && <em>{num(activeStudents.length)}</em>}
              {id === "dashboard" && <span className="active-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button
            className={
              "settings-nav " + (page === "settings" ? "selected" : "")
            }
            onClick={() => go("settings")}
          >
            <Settings size={19} />
            تنظیمات آموزشگاه
          </button>
          <div className="user">
            <span className="user-avatar">م</span>
            <div>
              <b>مدیر آموزشگاه</b>
              <small>حساب شخصی شما</small>
            </div>
            <ShieldCheck size={19} />
          </div>
        </div>
      </aside>
      {mobile && (
        <div className="sidebar-shade" onClick={() => setMobile(false)} />
      )}
      <div className="main-wrap">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-btn mobile-menu"
              aria-label="باز کردن منو"
              onClick={() => setMobile(true)}
            >
              <Menu size={23} />
            </button>
            <span>آموزشگاه گلاله</span>
            <ChevronLeft size={14} />
            <b>{title}</b>
          </div>
          <div className="top-tools">
            <span className="top-date">
              <CalendarDays size={16} />
              {new Intl.DateTimeFormat("fa-IR", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              }).format(new Date())}
            </span>
            <button
              className="safe-overview-btn"
              onClick={() => go("dashboard")}
              title="بستن جزئیات و بازگشت به خانه آموزشگاه بدون اطلاعات مالی"
            >
              <ShieldCheck size={17} />
              <span>نمای امن</span>
            </button>
            <button
              className="cloud-indicator"
              title={cloudSync.status}
              onClick={() => go("settings")}
              aria-label={"وضعیت ذخیره آنلاین: " + cloudSync.status}
            >
              <ShieldCheck size={16} />
              <span>
                {cloudSync.busy
                  ? "در حال همگام‌سازی"
                  : !cloudSync.user
                    ? "ابر: وارد نشده"
                    : cloudSync.choice
                      ? "ابر: بررسی لازم"
                      : cloudSync.status.includes("نشد")
                        ? "ابر: انتقال ناموفق"
                        : "وضعیت ابر"}
              </span>
            </button>
            <span className="divider" />
            <button
              className="notification icon-btn"
              aria-label="اعلان‌ها"
              onClick={() => setNotice(!notice)}
            >
              <Bell size={20} />
              {page !== "dashboard" && overdue.length > 0 && <i />}
            </button>
            <span className="mini-avatar">م</span>
          </div>
          {notice && (
            <div className="notification-pop">
              <b>
                {page === "dashboard"
                  ? "یادآوری‌های آموزشگاه"
                  : "یادآوری پرداخت‌ها"}
              </b>
              <p>
                {page === "dashboard"
                  ? "برنامه کلاس‌ها و حضور و غیاب امروز را بررسی کنید."
                  : `${num(overdue.length)} هنرجو با مانده شهریه و سررسید رسیده`}
              </p>
              <button
                onClick={() => {
                  go(page === "dashboard" ? "attendance" : "reports");
                  setNotice(false);
                }}
              >
                {page === "dashboard"
                  ? "دفتر حضور و غیاب"
                  : "مشاهده گزارش بدهکاران"}{" "}
                <ChevronLeft size={14} />
              </button>
            </div>
          )}
        </header>
        <main>
          {storageError && (
            <div className="error-banner">
              اطلاعات قبلی قابل خواندن نیست یا ذخیره‌سازی در دسترس نیست. پیش از
              هر تغییری، پشتیبان موجود را بررسی کنید.
            </div>
          )}
          {data.demo && (
            <div className="demo-banner">
              <span>
                <i />
                محیط نمایشی؛ اعداد و اسامی این صفحه نمونه هستند.
              </span>
            </div>
          )}
          <div className="page-heading">
            <div>
              <div className="eyebrow">آموزشگاه شما، منظم‌تر از همیشه</div>
              <h1>
                {page === "dashboard" ? "یک نگاه، همه‌چیز تحت کنترل" : title}
                {page === "dashboard" && (
                  <span className="greeting-flower">✺</span>
                )}
              </h1>
              <p>
                {page === "dashboard"
                  ? "برنامه کلاس‌ها و فعالیت‌های آموزشی امروز؛ بدون نمایش اطلاعات مالی."
                  : (
                      {
                        students: "همه هنرجوها و وضعیت شهریه‌شان، در یک نگاه.",
                        courses:
                          "رشته‌های آموزشی و شهریه هر دوره را مدیریت کنید.",
                        classes:
                          "برنامه منظم برای کلاس‌ها، استادها و هنرجویان.",
                        teachers: "همراهان شما در مسیر یادگیری و پیشرفت.",
                        attendance:
                          "حضور هر هنرجو، برای هر جلسه و با تاریخ مشخص.",
                        finance:
                          "تصویری روشن از دریافت‌ها، پرداخت‌ها و مانده حساب.",
                        reports: "گزارش‌های کاربردی برای تصمیم‌های بهتر.",
                        settings: "",
                      } as Record<string, string>
                    )[page]}
              </p>
            </div>
            {page !== "settings" && (
              <div className="heading-actions">
                {page !== "dashboard" && (
                  <button className="btn secondary" onClick={excel}>
                    <Download size={17} />
                    خروجی اکسل
                  </button>
                )}
                <button
                  className="btn primary"
                  onClick={() =>
                    open(
                      page === "courses"
                        ? "course"
                        : page === "classes"
                          ? "class"
                          : page === "teachers"
                            ? "teacher"
                            : page === "finance"
                              ? "payment"
                              : "student",
                    )
                  }
                >
                  <Plus size={18} />
                  {page === "courses"
                    ? "رشته جدید"
                    : page === "classes"
                      ? "کلاس جدید"
                      : page === "teachers"
                        ? "استاد جدید"
                        : page === "finance"
                          ? "ثبت دریافت"
                          : "افزودن هنرجو"}
                </button>
              </div>
            )}
          </div>
          {page === "dashboard" && <Dashboard data={data} go={go} />}
          {page === "students" && (
            <section className="panel">
              <div className="list-toolbar">
                <div>
                  <b>فهرست هنرجویان</b>
                  <span className="count-pill">
                    {num(activeStudents.length)} نفر
                  </span>
                </div>
                <div className="search-box">
                  <Search size={18} />
                  <input
                    aria-label="جست‌وجوی هنرجو"
                    placeholder="جست‌وجوی نام، کد ملی یا شماره تماس…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
              </div>
              <StudentTable />
            </section>
          )}
          {(page === "courses" || page === "classes") && (
            <div className="view-switch">
              <button
                className="btn secondary"
                aria-pressed={catalogView === "cards"}
                onClick={() => setCatalogView("cards")}
              >
                نمای کارتی
              </button>
              <button
                className="btn secondary"
                aria-pressed={catalogView === "list"}
                onClick={() => setCatalogView("list")}
              >
                نمای لیستی
              </button>
            </div>
          )}
          {page === "courses" && (
            <div
              className={
                "cards-grid " + (catalogView === "list" ? "catalog-list" : "")
              }
            >
              {data.courses.map((c) => (
                <section className="panel course-card" key={c.id}>
                  <span className={"large-icon " + c.color}>
                    <BookOpen />
                  </span>
                  <h2>{c.name}</h2>
                  <p>
                    {num(c.sessions)} جلسه آموزشی ·{" "}
                    {num(
                      activeStudents.filter((s) => s.courseId === c.id).length,
                    )}{" "}
                    هنرجو
                  </p>
                  <div className="price-row">
                    <span>شهریه نقدی</span>
                    <b>{money(c.cash)}</b>
                  </div>
                  <div className="price-row">
                    <span>شهریه اقساطی</span>
                    <b>{money(c.installment)}</b>
                  </div>
                  <button
                    className="btn secondary full"
                    onClick={() => open("student")}
                  >
                    <Plus size={16} />
                    ثبت‌نام هنرجو
                  </button>
                </section>
              ))}
              <button className="add-card" onClick={() => open("course")}>
                <Plus size={28} />
                تعریف رشته جدید
              </button>
            </div>
          )}
          {page === "teachers" && (
            <div
              className={
                "cards-grid " + (catalogView === "list" ? "catalog-list" : "")
              }
            >
              {activeTeachers.map((t, i) => (
                <section className="panel teacher-card" key={t.id}>
                  <span className={"big-avatar av" + (i % 4)}>{t.name[0]}</span>
                  <h2>{t.name}</h2>
                  <p>{t.specialty}</p>
                  <span className="badge success">
                    {num(
                      teacherClasses(data, t.id).filter(
                        (c) => c.progress.status === "active",
                      ).length,
                    )}{" "}
                    کلاس در جریان
                  </span>
                  <div className="price-row">
                    <span>شماره تماس</span>
                    <b dir="ltr">{t.phone || "ثبت نشده"}</b>
                  </div>
                  <div className="price-row">
                    <span>مجموع پرداخت به استاد</span>
                    <b>
                      {money(
                        data.transactions
                          .filter(
                            (x) => x.kind === "teacher" && x.teacherId === t.id,
                          )
                          .reduce((s, x) => s + effectiveAmount(data, x), 0),
                      )}
                    </b>
                  </div>
                  <button
                    className="btn primary full"
                    onClick={() => {
                      setTeacherProfileId(t.id);
                      open("teacherprofile");
                    }}
                  >
                    مشاهده پرونده و دوره‌های استاد
                  </button>
                  <button
                    className="btn secondary full"
                    onClick={() => open("teacherpay")}
                  >
                    ثبت پرداخت حق‌التدریس
                  </button>
                </section>
              ))}
              <button className="add-card" onClick={() => open("teacher")}>
                <Plus size={28} />
                افزودن استاد
              </button>
            </div>
          )}
          {page === "classes" && (
            <div
              className={
                "cards-grid " + (catalogView === "list" ? "catalog-list" : "")
              }
            >
              {data.classes.map((c) => (
                <section className="panel class-card" key={c.id}>
                  <div className="class-top">
                    <span className={"large-icon " + course(c.courseId)?.color}>
                      <CalendarDays />
                    </span>
                    <span className="badge neutral">
                      {num(c.sessions)} جلسه
                    </span>
                  </div>
                  <h2>{c.name}</h2>
                  <p>
                    <GraduationCap size={16} />
                    {teacher(c.teacherId)?.name || "استاد تعیین نشده"}
                  </p>
                  <button
                    className="btn secondary class-edit-btn"
                    onClick={() => {
                      setEditingClassId(c.id);
                      open("editclass");
                    }}
                  >
                    ویرایش برنامه کلاس
                  </button>
                  <div className="class-detail">
                    <span className="class-days-summary">
                      {scheduleLabel(c)}
                    </span>
                  </div>
                  <p className="muted">{c.notes}</p>
                  {data.holidays
                    ?.filter(
                      (h) =>
                        h.date >= c.start &&
                        c.days.includes(weekdayFor(h.date)),
                    )
                    .map((h) => (
                      <p key={h.date} className="form-note">
                        جلسهٔ {dateFa(h.date)} در تعطیلی {h.title} است
                        {c.makeups?.find((m) => m.originalDate === h.date)
                          ? `؛ جبرانی: ${dateFa(c.makeups.find((m) => m.originalDate === h.date)!.date)}`
                          : "؛ جبرانی تعیین نشده"}
                      </p>
                    ))}
                  <button
                    className="text-btn"
                    onClick={() => {
                      setClassNotesId(c.id);
                      open("classnotes");
                    }}
                  >
                    تعطیلی، توضیحات و جلسه جبرانی
                  </button>
                  <div className="price-row">
                    <span>شروع دوره</span>
                    <b>{dateFa(c.start)}</b>
                  </div>
                  <div className="price-row">
                    <span>پایان دوره</span>
                    <b>{dateFa(c.finish || "")}</b>
                  </div>
                  <ClassRoster data={data} classroom={c} save={persist} />
                  <div className="price-row">
                    <span>هنرجویان کلاس</span>
                    <b>
                      {num(
                        activeStudents.filter((s) => s.classId === c.id).length,
                      )}{" "}
                      نفر
                    </b>
                  </div>
                  <button
                    className="btn secondary full"
                    onClick={() => {
                      go("attendance");
                      setClassFilter(c.id);
                      setMarks(
                        data.sessions.find(
                          (s) => s.classId === c.id && s.date === sessionDate,
                        )?.marks || {},
                      );
                    }}
                  >
                    <ClipboardCheck size={16} />
                    لیست کلاس و حضور و غیاب
                  </button>
                </section>
              ))}
              <button className="add-card" onClick={() => open("class")}>
                <Plus size={28} />
                تعریف کلاس جدید
              </button>
            </div>
          )}
          {page === "attendance" && (
            <section className="panel">
              <PanelHead
                title="دفتر حضور و غیاب"
                sub="ابتدا کلاس و تاریخ جلسه را انتخاب کنید."
              />
              <p className="form-note">
                {data.classes.find((c) => c.id === classFilter)?.name ||
                  "کلاس انتخاب نشده"}{" "}
                · {dateFa(sessionDate)} ·{" "}
                {data.sessions.some(
                  (s) => s.classId === classFilter && s.date === sessionDate,
                )
                  ? "جلسهٔ ثبت‌شده — قابل ویرایش"
                  : "جلسهٔ جدید"}
              </p>
              <div className="attendance-controls">
                <Field label="انتخاب کلاس">
                  <select
                    value={classFilter}
                    onChange={(e) => {
                      setClassFilter(e.target.value);
                      setMarks(
                        data.sessions.find(
                          (s) =>
                            s.classId === e.target.value &&
                            s.date === sessionDate,
                        )?.marks || {},
                      );
                    }}
                  >
                    <option value="">انتخاب کنید</option>
                    {data.classes.map((c) => (
                      <option value={c.id} key={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="تاریخ جلسه">
                  <PersianDateInput
                    value={sessionDate}
                    required
                    label="تاریخ جلسه"
                    onChange={(value) => {
                      setSessionDate(value);
                      setMarks(
                        data.sessions.find(
                          (s) => s.classId === classFilter && s.date === value,
                        )?.marks || {},
                      );
                    }}
                  />
                </Field>
                <span className="muted">{dateFa(sessionDate)}</span>
              </div>
              {data.holidays?.some((h) => h.date === sessionDate) && (
                <p className="form-note">
                  این تاریخ تعطیل ثبت شده است:{" "}
                  {data.holidays.find((h) => h.date === sessionDate)?.title}.
                  پیش از ثبت حضور، جلسهٔ اصلی یا جبرانی را بررسی کنید.
                </p>
              )}
              {classFilter ? (
                <>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>نام هنرجو</th>
                          <th>وضعیت جلسه</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeStudents
                          .filter((s) => s.classId === classFilter)
                          .map((s) => (
                            <tr key={s.id}>
                              <td>{s.name}</td>
                              <td>
                                <div className="attendance-options">
                                  {["حاضر", "غایب", "تأخیر", "غیبت موجه"].map(
                                    (status) => (
                                      <button
                                        className={
                                          marks[s.id] === status ? "chosen" : ""
                                        }
                                        onClick={() =>
                                          setMarks({ ...marks, [s.id]: status })
                                        }
                                        key={status}
                                      >
                                        {marks[s.id] === status && (
                                          <Check size={13} />
                                        )}{" "}
                                        {status}
                                      </button>
                                    ),
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="panel-padding">
                    <button
                      className="btn primary"
                      disabled={busy}
                      onClick={async () => {
                        const enrolled = activeStudents.filter(
                          (s) => s.classId === classFilter,
                        );
                        if (
                          !sessionDate ||
                          !enrolled.length ||
                          enrolled.some((s) => !marks[s.id])
                        ) {
                          notify(
                            "تاریخ و وضعیت همه هنرجویان کلاس را مشخص کنید.",
                          );
                          return;
                        }
                        const d = structuredClone(data);
                        const existing = d.sessions.find(
                          (s) =>
                            s.classId === classFilter && s.date === sessionDate,
                        );
                        if (existing) existing.marks = marks;
                        else
                          d.sessions.push({
                            id: uid(),
                            classId: classFilter,
                            date: sessionDate,
                            marks,
                          });
                        if (await persist(d))
                          notify("حضور و غیاب این جلسه ذخیره شد");
                      }}
                    >
                      <Check size={17} />
                      ذخیره حضور و غیاب
                    </button>
                  </div>
                </>
              ) : (
                <Empty text="کلاس مورد نظر را انتخاب کنید" />
              )}
              {classFilter && (
                <ClassRegister data={data} classId={classFilter} />
              )}
              <div className="session-history">
                <h3>جلسات ثبت‌شده</h3>
                {data.sessions
                  .filter((s) => !classFilter || s.classId === classFilter)
                  .map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setClassFilter(s.classId);
                        setSessionDate(s.date);
                        setMarks(s.marks);
                        notify(
                          "جلسهٔ " +
                            dateFa(s.date) +
                            " برای مشاهده و ویرایش باز شد",
                        );
                        document
                          .querySelector(".attendance-controls")
                          ?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                      }}
                    >
                      {data.classes.find((c) => c.id === s.classId)?.name} ·{" "}
                      {dateFa(s.date)}
                      <ChevronLeft size={15} />
                    </button>
                  ))}
                {!data.sessions.length && (
                  <p className="muted">هنوز جلسه‌ای ثبت نشده است.</p>
                )}
              </div>
            </section>
          )}
          {page === "calendar" && (
            <AcademyCalendar data={data} save={persist} busy={busy} />
          )}
          {page === "finance" && (
            <>
              <StatCards />
              <Cashbooks data={data} />
              <div className="finance-actions">
                <button className="btn primary" onClick={() => open("payment")}>
                  <Plus size={17} />
                  دریافت شهریه
                </button>
                <button
                  className="btn secondary"
                  onClick={() => open("teacherpay")}
                >
                  <GraduationCap size={17} />
                  پرداخت به استاد
                </button>
                <button
                  className="btn secondary"
                  onClick={() => open("expense")}
                >
                  <Receipt size={17} />
                  ثبت هزینه
                </button>
              </div>
              <section className="panel">
                <PanelHead
                  title="دفتر تراکنش‌ها"
                  sub="مبالغ واقعی دریافت‌شده و پرداخت‌شده"
                />
                <DateFilters
                  from={from}
                  to={to}
                  setFrom={setFrom}
                  setTo={setTo}
                />
                <Transactions />
              </section>
            </>
          )}
          {page === "reports" && (
            <>
              <StatCards />
              <section className="panel">
                <PanelHead
                  title="هنرجویان دارای مانده شهریه"
                  sub="مانده کل قرارداد؛ سررسید هر پرونده در جزئیات قابل مشاهده است."
                  extra={
                    <button className="btn secondary" onClick={excel}>
                      <Download size={16} />
                      دریافت اکسل
                    </button>
                  }
                />
                <StudentTable list={debts} />
              </section>
              <section className="panel report-transactions">
                <PanelHead title="گزارش تراکنش‌های بازه زمانی" />
                <DateFilters
                  from={from}
                  to={to}
                  setFrom={setFrom}
                  setTo={setTo}
                />
                <div className="period-total">
                  دریافتی این بازه:{" "}
                  <b>
                    {money(cashbook(data, from || "0000", to || "9999").income)}
                  </b>
                  <span>
                    پرداختی:{" "}
                    <b>
                      {money(cashbook(data, from || "0000", to || "9999").out)}
                    </b>
                  </span>
                </div>
                <Transactions />
              </section>
            </>
          )}
          <div className="cloud-settings" hidden={page !== "settings"}>
            <CloudPanel sync={cloudSync} />
          </div>
          {page === "settings" && (
            <>
              <BiometricSettings />
              <DocumentsSettings />
            </>
          )}
          <NotificationSettings data={data} visible={page === "settings"} />
          {page === "settings" && (
            <div className="settings-grid">
              <section className="panel panel-padding">
                <span className="large-icon green">
                  <HardDrive />
                </span>
                <h2>پشتیبان‌گیری</h2>
                {(data.students.some((s) => s.deleted) ||
                  data.teachers.some((t) => t.deleted)) && (
                  <button
                    className="text-btn"
                    onClick={() => open("deletedrecords")}
                  >
                    پرونده‌های حذف‌شده و بازگردانی
                  </button>
                )}
                <p className="muted">
                  پیش از تعویض دستگاه یا نصب دوباره، یک فایل پشتیبان بگیرید و در
                  جای امن نگه دارید. این فایل شامل اطلاعات آموزشگاه است.
                </p>
                <p className="muted">
                  برای برگرداندن اطلاعات از فایل ذخیره‌شده، «بازیابی پشتیبان» را
                  بزنید. بازیابی، اطلاعات فعلی این دستگاه را جایگزین می‌کند.
                </p>
                <div className="settings-buttons">
                  <button
                    className="btn primary"
                    onClick={() =>
                      download(
                        new Blob([JSON.stringify(data, null, 2)], {
                          type: "application/json",
                        }),
                        `golale-backup-${today()}.json`,
                      )
                    }
                  >
                    <Download size={17} />
                    دانلود پشتیبان
                  </button>
                  <button
                    className="btn secondary"
                    disabled={busy}
                    onClick={async () => {
                      if (!native) {
                        restoreRef.current?.click();
                        return;
                      }
                      try {
                        const raw = await restoreFile();
                        if (raw !== null) await restoreBackup(raw);
                      } catch {
                        notify("فایل پشتیبان خوانده نشد یا معتبر نیست.");
                      }
                    }}
                  >
                    <Upload size={17} />
                    بازیابی پشتیبان
                  </button>
                </div>
                <input
                  hidden
                  ref={restoreRef}
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const input = e.currentTarget;
                    const file = input.files?.[0];
                    if (!file) return;
                    try {
                      if (file.size > 10000000) throw new Error();
                      await restoreBackup(await file.text());
                    } catch {
                      notify("فایل پشتیبان معتبر نیست.");
                    } finally {
                      input.value = "";
                    }
                  }}
                />
              </section>
            </div>
          )}
        </main>
      </div>
      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal("");
          }}
        >
          <section
            className={"modal " + (modal === "profile" ? "profile-modal" : "")}
            role="dialog"
            aria-modal="true"
            aria-label="پنجره اطلاعات"
          >
            <div className="modal-header">
              <h2>
                {(
                  {
                    student: "ثبت‌نام هنرجوی جدید",
                    course: "تعریف رشته و شهریه",
                    teacher: "افزودن استاد",
                    teacherprofile: "پرونده استاد",
                    class: "تعریف کلاس جدید",
                    editclass: "ویرایش برنامه کلاس",
                    payment: "ثبت دریافت شهریه",
                    expense: "ثبت هزینه آموزشگاه",
                    teacherpay: "پرداخت به استاد",
                    profile: "پرونده هنرجو",
                    enrollmentreceipt: "رسید ثبت‌نام",
                    agreement: "تعهد اقساط",
                    classnotes: "جلسه جبرانی",
                    reversal: "اصلاح پرداخت",
                    cancelenrollment: "لغو ثبت‌نام",
                    editstudent: "ویرایش پرونده هنرجو",
                    editteacher: "ویرایش پرونده استاد",
                    installmentpayment: "ثبت دریافت قسط",
                    deletedrecords: "پرونده‌های حذف‌شده",
                    assignment: "تعیین کلاس هنرجو",
                  } as Record<string, string>
                )[modal] || "رسید پرداخت"}
              </h2>
              <button
                className="icon-btn"
                aria-label="بستن پنجره"
                onClick={() => setModal("")}
              >
                <X size={21} />
              </button>
            </div>
            {(modal === "enrollmentreceipt" || modal === "agreement") &&
            selected ? (
              <EnrollmentReceipt
                data={data}
                student={data.students.find((s) => s.id === selected.id)!}
                agreement={modal === "agreement"}
              />
            ) : modal === "classnotes" ? (
              <ClassNotes
                data={data}
                classroom={data.classes.find((c) => c.id === classNotesId)!}
                busy={busy}
                save={async (next) =>
                  persist({
                    ...currentData.current,
                    classes: currentData.current.classes.map((c) =>
                      c.id === next.id ? next : c,
                    ),
                  })
                }
              />
            ) : modal === "reversal" ? (
              <ReversalForm
                data={data}
                transaction={data.transactions.find(
                  (t) => t.id === reversalId,
                )!}
                busy={busy}
                save={async (amount, reason, date) => {
                  if (
                    await persist(
                      reversePayment(
                        currentData.current,
                        reversalId,
                        amount,
                        reason,
                        date,
                      ),
                    )
                  )
                    setModal("");
                }}
              />
            ) : modal === "cancelenrollment" && selected ? (
              <CancellationForm
                amount={paid(data, selected.id)}
                busy={busy}
                save={async (reason) => {
                  if (
                    await persist(
                      cancelEnrollment(
                        currentData.current,
                        selected.id,
                        reason,
                      ),
                    )
                  ) {
                    setModal("");
                    setSelected(null);
                    notify("ثبت‌نام لغو و کسر مبلغ ثبت شد");
                  }
                }}
              />
            ) : modal === "deletedrecords" ? (
              <div>
                {[
                  ...data.students
                    .filter((s) => s.deleted)
                    .map((s) => ({ ...s, kind: "student" })),
                  ...data.teachers
                    .filter((t) => t.deleted)
                    .map((t) => ({ ...t, kind: "teacher" })),
                ].map((item) => (
                  <div className="price-row" key={item.kind + item.id}>
                    <span>
                      {item.name} ·{" "}
                      {item.kind === "student" ? "هنرجو" : "استاد"}
                    </span>
                    <button
                      className="btn secondary"
                      disabled={busy}
                      onClick={async () => {
                        const next = structuredClone(currentData.current);
                        if (item.kind === "student") {
                          const record = next.students.find(
                            (s) => s.id === item.id,
                          );
                          if (record) record.deleted = false;
                        } else {
                          const record = next.teachers.find(
                            (t) => t.id === item.id,
                          );
                          if (record) record.deleted = false;
                        }
                        if (await persist(next)) notify("پرونده بازگردانده شد");
                      }}
                    >
                      بازگرداندن پرونده
                    </button>
                  </div>
                ))}
              </div>
            ) : modal === "editstudent" || modal === "editteacher" ? (
              <RecordEditor
                data={data}
                student={
                  modal === "editstudent"
                    ? data.students.find((s) => s.id === selected?.id)
                    : undefined
                }
                teacher={
                  modal === "editteacher"
                    ? teacher(teacherProfileId)
                    : undefined
                }
                busy={busy}
                saveStudent={async (next, reset) => {
                  let updated = editStudent(currentData.current, next);
                  if (reset)
                    updated = {
                      ...updated,
                      transactions: updated.transactions.map((t) => {
                        if (t.studentId !== next.id) return t;
                        const { installmentId: _, ...rest } = t;
                        return rest;
                      }),
                    };
                  if (await persist(updated)) {
                    setSelected(next);
                    setModal("profile");
                  }
                }}
                saveTeacher={async (next) => {
                  if (
                    await persist({
                      ...currentData.current,
                      teachers: currentData.current.teachers.map((t) =>
                        t.id === next.id ? next : t,
                      ),
                    })
                  )
                    setModal("teacherprofile");
                }}
              />
            ) : modal === "installmentpayment" && selected ? (
              <InstallmentPayment
                amount={
                  installmentStatus(data, selected).find(
                    (i) => i.id === installmentId,
                  )?.remaining || 0
                }
                busy={busy}
                save={async (date, method) => {
                  const next = recordInstallment(
                    currentData.current,
                    selected.id,
                    installmentId,
                    date,
                    method,
                  );
                  if (await persist(next)) {
                    setModal("profile");
                    notify("پرداخت قسط ثبت شد");
                  }
                }}
              />
            ) : modal === "teacherprofile" ? (
              <>
                <div className="settings-buttons">
                  <button
                    className="btn secondary"
                    onClick={() => open("editteacher")}
                  >
                    ویرایش اطلاعات استاد
                  </button>
                  <button
                    className="btn secondary"
                    disabled={busy}
                    onClick={() =>
                      void removeRecord("teacher", teacherProfileId)
                    }
                  >
                    حذف استاد
                  </button>
                </div>
                <TeacherProfile data={data} id={teacherProfileId} />
              </>
            ) : modal === "profile" && selected ? (
              <>
                <div className="settings-buttons">
                  <button
                    className="btn secondary"
                    onClick={() => open("editstudent")}
                  >
                    ویرایش اطلاعات هنرجو
                  </button>
                  <button
                    className="btn secondary"
                    disabled={busy}
                    onClick={() => void removeRecord("student", selected.id)}
                  >
                    حذف هنرجو
                  </button>
                </div>
                <div className="profile-top">
                  <span className="big-avatar av0">{selected.name[0]}</span>
                  <div>
                    <h2>{selected.name}</h2>
                    <p>{course(selected.courseId)?.name}</p>
                    <p>
                      {data.classes.find((c) => c.id === selected.classId)
                        ? scheduleLabel(
                            data.classes.find(
                              (c) => c.id === selected.classId,
                            )!,
                          )
                        : "کلاس تعیین نشده"}
                    </p>
                  </div>
                  <span className="badge success">
                    {selected.plan === "cash"
                      ? "ثبت‌نام نقدی"
                      : "ثبت‌نام اقساطی"}
                  </span>
                </div>
                <div className="profile-info">
                  <span>
                    نام پدر<b>{selected.fatherName || "—"}</b>
                  </span>
                  <span>
                    مدارک
                    <b>
                      {selected.documentsReceived ? "تحویل شده" : "تحویل نشده"}
                    </b>
                  </span>
                  <span>
                    شهریه اصلی
                    <b>{money(selected.originalTuition ?? selected.tuition)}</b>
                  </span>
                  <span>
                    تخفیف<b>{money(selected.discount || 0)}</b>
                  </span>
                  <span>
                    تاریخ تولد<b>{dateFa(selected.birthDate || "")}</b>
                  </span>
                  <span>
                    محل صدور شناسنامه<b>{selected.issuancePlace || "—"}</b>
                  </span>
                  <span>
                    کد ملی<b>{selected.nationalId || "—"}</b>
                  </span>
                  <span>
                    شماره تماس<b dir="ltr">{selected.phone || "—"}</b>
                  </span>
                  <span>
                    تاریخ ثبت‌نام<b>{dateFa(selected.joined)}</b>
                  </span>
                  <span>
                    کلاس
                    <b>
                      {data.classes.find((c) => c.id === selected.classId)
                        ?.name || "تعیین نشده"}
                    </b>
                  </span>
                  <span>
                    سررسید پرداخت<b>{dateFa(nextDue(data, selected))}</b>
                  </span>
                  <span>
                    شهریه توافق‌شده<b>{money(selected.tuition)}</b>
                  </span>
                </div>
                <div className="balance-strip">
                  <span>
                    پرداخت‌شده<b>{money(paid(data, selected.id))}</b>
                  </span>
                  <span>
                    مانده شهریه<b>{money(balance(data, selected))}</b>
                  </span>
                </div>
                <p className="muted">{selected.notes}</p>
                <InstallmentPanel
                  data={data}
                  student={selected}
                  configure={() => open("editstudent")}
                  pay={(id) => {
                    setInstallmentId(id);
                    open("installmentpayment");
                  }}
                />
                <div className="settings-buttons">
                  <button
                    className="btn secondary"
                    onClick={() => open("enrollmentreceipt")}
                  >
                    چاپ رسید ثبت‌نام
                  </button>
                  <button
                    className="btn secondary"
                    onClick={() => open("agreement")}
                  >
                    چاپ تعهد اقساط
                  </button>
                  {windowsDocuments() && (
                    <button
                      className="btn secondary"
                      onClick={async () => {
                        try {
                          await prepareDocuments(
                            selected.id,
                            selected.name,
                            true,
                          );
                        } catch (e) {
                          notify((e as Error).message);
                        }
                      }}
                    >
                      باز کردن پوشه مدارک
                    </button>
                  )}
                </div>
                <h3>سوابق پرداخت</h3>
                {data.transactions
                  .filter((t) => t.studentId === selected.id)
                  .map((t) => (
                    <div className="price-row" key={t.id}>
                      <span>
                        {dateFa(t.date)} · {t.method}
                      </span>
                      <b
                        className={
                          t.kind === "reversal" ? "negative" : "positive"
                        }
                      >
                        {t.kind === "reversal" ? "برگشت: " : ""}
                        {money(t.amount)}
                      </b>
                    </div>
                  ))}
                <details className="compact-history">
                  <summary>
                    سوابق حضور و غیاب (
                    {num(
                      data.sessions.filter((s) => s.marks[selected.id]).length,
                    )}{" "}
                    جلسه)
                  </summary>
                  {data.sessions
                    .filter((s) => s.marks[selected.id])
                    .map((s) => (
                      <div className="price-row" key={s.id}>
                        <span>{dateFa(s.date)}</span>
                        <b>{s.marks[selected.id]}</b>
                      </div>
                    ))}
                  {!data.sessions.some((s) => s.marks[selected.id]) && (
                    <p className="muted">هنوز حضور و غیابی ثبت نشده است.</p>
                  )}
                </details>
                <button
                  className="btn secondary full"
                  onClick={() => open("assignment")}
                >
                  تعیین یا تغییر کلاس
                </button>
                <button
                  className="btn primary full"
                  onClick={() => open("payment")}
                >
                  <Plus size={16} />
                  ثبت پرداخت جدید
                </button>
              </>
            ) : modal.startsWith("receipt:") ? (
              (() => {
                const t = data.transactions.find(
                  (t) => t.id === modal.split(":")[1],
                );
                return t ? (
                  <div className="receipt">
                    <Flower2 size={35} />
                    <h2>آموزشگاه گلاله</h2>
                    <h3>
                      رسید{" "}
                      {t.kind === "reversal"
                        ? "اصلاح / برگشت وجه"
                        : t.kind === "income"
                          ? "دریافت وجه"
                          : "پرداخت وجه"}
                    </h3>
                    <p>
                      {student(t.studentId)?.name ||
                        teacher(t.teacherId)?.name ||
                        "هزینه آموزشگاه"}
                    </p>
                    <strong>{money(t.amount)}</strong>
                    <p>
                      {dateFa(t.date)} · {t.method}
                    </p>
                    <p>{t.note}</p>
                    <small>شناسه تراکنش: {t.id}</small>
                    {t.kind === "reversal" && <p>اصلاح رسید: {t.reverses}</p>}
                    <button
                      className="btn primary full"
                      onClick={() => window.print()}
                    >
                      <Printer size={17} />
                      چاپ رسید
                    </button>
                  </div>
                ) : null;
              })()
            ) : (
              <form
                key={`${modal}:${editingClassId}:${reuseStudent}`}
                onSubmit={saveForm}
              >
                <div className="form-grid">
                  {modal === "student" && (
                    <>
                      <Field label="ثبت‌نام از پروندهٔ قبلی">
                        <select
                          value={reuseStudent}
                          onChange={(e) => setReuseStudent(e.target.value)}
                        >
                          <option value="">هنرجوی جدید</option>
                          {activeStudents
                            .filter(
                              (s, i, list) =>
                                list.findIndex(
                                  (x) => x.nationalId === s.nationalId,
                                ) === i,
                            )
                            .map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name} · {s.nationalId}
                              </option>
                            ))}
                        </select>
                      </Field>
                      <Field label="تاریخ تولد (اختیاری)">
                        <PersianDateInput
                          name="birthDate"
                          defaultValue={
                            data.students.find((s) => s.id === reuseStudent)
                              ?.birthDate
                          }
                          max={today()}
                        />
                      </Field>
                      <Field label="محل صدور شناسنامه">
                        {input("issuancePlace", "text", false)}
                      </Field>
                      <Field label="تاریخ دریافت شهریه">
                        <PersianDateInput
                          name="receivedDate"
                          defaultValue={today()}
                          max={today()}
                          required
                        />
                      </Field>
                      <Field label="نام و نام خانوادگی">{input("name")}</Field>
                      <Field label="نام پدر">
                        {input("fatherName", "text", false)}
                      </Field>
                      <Field label="کد ملی">
                        {input("nationalId", "text", true, "۱۰ رقم")}
                      </Field>
                      <Field label="شماره موبایل">
                        {input("phone", "tel", true, "09xxxxxxxxx")}
                      </Field>
                      <Field label="رشته آموزشی">{courseSelect}</Field>
                      <Field label="کلاس">
                        <select
                          name="classId"
                          key={registrationCourse}
                          defaultValue=""
                          disabled={!registrationCourse}
                        >
                          <option value="">بعداً تعیین می‌کنم</option>
                          {data.classes
                            .filter((c) => c.courseId === registrationCourse)
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name} · {scheduleLabel(c)}
                              </option>
                            ))}
                        </select>
                      </Field>
                      <PaymentTerms
                        key={registrationCourse}
                        base={course(registrationCourse)?.installment || 0}
                        cashPrice={course(registrationCourse)?.cash}
                        onPlanChange={setRegistrationPlan}
                      />
                      <Field label="وضعیت مدارک">
                        <label className="check-line">
                          <input type="checkbox" name="documentsReceived" />{" "}
                          مدارک تحویل شده است
                        </label>
                      </Field>
                      <Field label="توضیحات">
                        {input("notes", "text", false)}
                      </Field>
                    </>
                  )}
                  {modal === "assignment" && (
                    <Field label="کلاس هم‌رشته هنرجو">
                      <select
                        name="classId"
                        defaultValue={selected?.classId || ""}
                      >
                        <option value="">بدون کلاس</option>
                        {data.classes
                          .filter((c) => c.courseId === selected?.courseId)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                    </Field>
                  )}
                  {modal === "course" && (
                    <>
                      <Field label="عنوان رشته / دوره">{input("name")}</Field>
                      <Field label="تعداد جلسات">
                        {input("sessions", "number")}
                      </Field>
                      <Field label="شهریه نقدی (تومان)">
                        {input("cash", "number")}
                      </Field>
                      <Field label="شهریه اقساطی (تومان)">
                        {input("installment", "number")}
                      </Field>
                    </>
                  )}
                  {modal === "teacher" && (
                    <>
                      <Field label="نام و نام خانوادگی">{input("name")}</Field>
                      <Field label="تخصص">{input("specialty")}</Field>
                      <Field label="کد ملی">
                        {input("nationalId", "text", false)}
                      </Field>
                      <Field label="ایمیل">
                        {input("email", "email", false)}
                      </Field>
                      <Field label="نشانی">
                        {input("address", "text", false)}
                      </Field>
                      <Field label="توضیحات">
                        {input("notes", "text", false)}
                      </Field>
                      <Field label="شماره تماس">
                        {input("phone", "tel", false)}
                      </Field>
                    </>
                  )}
                  {(modal === "class" || modal === "editclass") && (
                    <>
                      <Field label="عنوان کلاس">
                        <input
                          name="name"
                          required
                          defaultValue={editingClass?.name}
                        />
                      </Field>
                      <Field label="رشته">
                        <select
                          name="courseId"
                          required
                          defaultValue={editingClass?.courseId || ""}
                        >
                          <option value="" disabled>
                            انتخاب رشته
                          </option>
                          {data.courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="استاد">
                        <select
                          name="teacherId"
                          defaultValue={editingClass?.teacherId || ""}
                        >
                          <option value="">استاد هنوز مشخص نیست</option>
                          {activeTeachers.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <WeekdayPicker
                        defaultDays={editingClass?.days}
                        slots={editingClass?.slots}
                        time={editingClass?.time}
                        end={editingClass?.end}
                      />
                      <Field label="توضیحات کلاس">
                        {
                          <input
                            name="notes"
                            defaultValue={editingClass?.notes || ""}
                          />
                        }
                      </Field>
                      <Field label="تاریخ شروع">
                        <PersianDateInput
                          name="start"
                          required
                          defaultValue={editingClass?.start}
                        />
                      </Field>
                      <Field label="تاریخ پایان دوره">
                        <PersianDateInput
                          name="finish"
                          defaultValue={editingClass?.finish}
                        />
                      </Field>
                      <Field label="تعداد جلسات">
                        <input
                          name="sessions"
                          type="number"
                          min="1"
                          step="1"
                          required
                          defaultValue={editingClass?.sessions}
                        />
                      </Field>
                    </>
                  )}
                  {["payment", "expense", "teacherpay"].includes(modal) && (
                    <>
                      {modal === "payment" && (
                        <Field label="هنرجو">
                          <select
                            name="studentId"
                            defaultValue={selected?.id || ""}
                            required
                          >
                            <option value="" disabled>
                              انتخاب هنرجو
                            </option>
                            {activeStudents
                              .filter((s) => balance(data, s) > 0)
                              .map((s) => (
                                <option value={s.id} key={s.id}>
                                  {s.name} · مانده {num(balance(data, s))}
                                </option>
                              ))}
                          </select>
                        </Field>
                      )}
                      {modal === "teacherpay" && (
                        <Field label="استاد">
                          <select name="teacherId" required defaultValue="">
                            <option value="" disabled>
                              انتخاب استاد
                            </option>
                            {activeTeachers.map((t) => (
                              <option value={t.id} key={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        </Field>
                      )}
                      <Field label="مبلغ (تومان)">
                        {input("amount", "number")}
                      </Field>
                      <Field label="تاریخ">
                        <PersianDateInput
                          name="date"
                          required
                          defaultValue={today()}
                        />
                      </Field>
                      <Field label="روش پرداخت">
                        <select name="method">
                          <option>کارت به کارت</option>
                          <option>انتقال بانکی</option>
                          <option>نقدی</option>
                          <option>کارت‌خوان</option>
                        </select>
                      </Field>
                      <Field label="شرح / شماره پیگیری">
                        {input("note", "text", false)}
                      </Field>
                    </>
                  )}
                </div>
                {error && (
                  <div className="form-error">
                    <AlertCircle size={17} />
                    {error}
                  </div>
                )}
                <div className="modal-actions">
                  <button className="btn primary" type="submit" disabled={busy}>
                    <Check size={17} />
                    ثبت و ذخیره
                  </button>
                  <button
                    className="btn secondary"
                    type="button"
                    onClick={() => setModal("")}
                  >
                    انصراف
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={20} />
          {toast}
        </div>
      )}
    </div>
  );
}
function Empty({ text, detail }: { text: string; detail?: string }) {
  return (
    <div className="empty">
      <BookOpen size={29} />
      <b>{text}</b>
      {detail && <p>{detail}</p>}
    </div>
  );
}
function PanelHead({
  title,
  sub,
  extra,
}: {
  title: string;
  sub?: string;
  extra?: React.ReactNode;
}) {
  return (
    <div className="panel-head">
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {extra}
    </div>
  );
}
function Stat({
  title,
  value,
  icon,
  note,
  color,
}: {
  title: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  note: string;
  color: string;
}) {
  return (
    <section className="stat">
      <div className="stat-head">
        <span>{title}</span>
        <span className={"stat-icon " + color}>{icon}</span>
      </div>
      <strong>{value}</strong>
      <div className="stat-note">
        <span className={"small-dot " + color} />
        {note}
      </div>
    </section>
  );
}
function DateFilters({
  from,
  to,
  setFrom,
  setTo,
}: {
  from: string;
  to: string;
  setFrom: (s: string) => void;
  setTo: (s: string) => void;
}) {
  return (
    <div className="date-filters">
      <SlidersHorizontal size={17} />
      <label>
        از تاریخ{" "}
        <PersianDateInput
          label="از تاریخ"
          value={from}
          max={to || undefined}
          onChange={setFrom}
        />
      </label>
      <label>
        تا تاریخ{" "}
        <PersianDateInput
          label="تا تاریخ"
          value={to}
          min={from || undefined}
          onChange={setTo}
        />
      </label>
      <button
        className="text-btn"
        onClick={() => {
          setFrom("");
          setTo("");
        }}
      >
        همه تاریخ‌ها
      </button>
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
root.render(
  <div className="boot-screen" role="status">
    <Flower2 size={36} />
    <h1>گلاله</h1>
    <p>در حال باز کردن اطلاعات دستگاه…</p>
  </div>,
);
async function start() {
  try {
    const repository = await createRepository();
    const stored = await repository.load();
    const data = stored ?? (isTauri() ? emptyData() : demoData());
    if (!stored) await repository.save(data);
    root.render(
      <React.StrictMode>
        <BiometricGate>
          <App initialData={data} repository={repository} />
        </BiometricGate>
      </React.StrictMode>,
    );
  } catch {
    root.render(
      <div className="boot-screen" role="alert">
        <ShieldCheck size={36} />
        <h1>اطلاعات باز نشد</h1>
        <p>
          برای حفاظت از داده‌ها، اطلاعات فعلی جایگزین یا پاک نشده است. دسترسی و
          فضای دستگاه را بررسی کنید.
        </p>
        <button
          className="btn primary"
          onClick={() => window.location.reload()}
        >
          تلاش دوباره
        </button>
      </div>,
    );
  }
}
void start();
