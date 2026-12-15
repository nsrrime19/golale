export type Installment = { id: string; amount: number; due: string };
export type Student = {
  deleted?: boolean;
  installments?: Installment[];
  id: string;
  name: string;
  nationalId: string;
  phone: string;
  courseId: string;
  classId: string;
  plan: string;
  tuition: number;
  joined: string;
  notes: string;
  due: string;
};
export type Course = {
  id: string;
  name: string;
  cash: number;
  installment: number;
  sessions: number;
  color: string;
};
export type Teacher = {
  deleted?: boolean;
  id: string;
  name: string;
  phone: string;
  specialty: string;
  nationalId?: string;
  email?: string;
  address?: string;
  notes?: string;
};
export type Classroom = {
  id: string;
  name: string;
  courseId: string;
  teacherId: string;
  days: string[];
  time: string;
  end: string;
  start: string;
  sessions: number;
};
export type Transaction = {
  installmentId?: string;
  id: string;
  kind: "income" | "teacher" | "expense";
  studentId: string;
  teacherId: string;
  amount: number;
  date: string;
  note: string;
  method: string;
};
export type Session = {
  id: string;
  classId: string;
  date: string;
  marks: Record<string, string>;
};
export type Data = {
  version: 2;
  students: Student[];
  courses: Course[];
  teachers: Teacher[];
  classes: Classroom[];
  transactions: Transaction[];
  sessions: Session[];
  demo: boolean;
};
export const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tehran" });
export const uid = () => crypto.randomUUID();
export const num = (n: number) => new Intl.NumberFormat("fa-IR").format(n);
export const dateFa = (date: string, short = false) =>
  date
    ? new Intl.DateTimeFormat("fa-IR", {
        year: short ? undefined : "numeric",
        month: short ? "short" : "2-digit",
        day: "2-digit",
        timeZone: "UTC",
      }).format(new Date(date + "T12:00:00Z"))
    : "—";
export const emptyData = (): Data => ({
  version: 2,
  students: [],
  courses: [],
  teachers: [],
  classes: [],
  transactions: [],
  sessions: [],
  demo: false,
});
export const paid = (d: Data, id: string) =>
  d.transactions
    .filter((t) => t.kind === "income" && t.studentId === id)
    .reduce((s, t) => s + t.amount, 0);
export const balance = (d: Data, s: Student) =>
  Math.max(0, s.tuition - paid(d, s.id));
export const totals = (d: Data) => {
  const sum = (k: string) =>
    d.transactions
      .filter((t) => t.kind === k)
      .reduce((s, t) => s + t.amount, 0);
  return {
    income: sum("income"),
    expense: sum("expense"),
    teacher: sum("teacher"),
    net: sum("income") - sum("expense") - sum("teacher"),
    debt: d.students
      .filter((s) => !s.deleted)
      .reduce((s, x) => s + balance(d, x), 0),
  };
};
export function demoData(): Data {
  const d = emptyData();
  d.demo = true;
  d.courses = [
    {
      id: "c1",
      name: "طراحی و دوخت",
      cash: 8500000,
      installment: 10000000,
      sessions: 24,
      color: "peach",
    },
    {
      id: "c2",
      name: "طراحی گرافیک",
      cash: 6500000,
      installment: 7500000,
      sessions: 18,
      color: "purple",
    },
    {
      id: "c3",
      name: "حسابداری مقدماتی",
      cash: 5000000,
      installment: 6000000,
      sessions: 16,
      color: "blue",
    },
    {
      id: "c4",
      name: "آرایش و زیبایی",
      cash: 12000000,
      installment: 14000000,
      sessions: 30,
      color: "pink",
    },
  ];
  d.teachers = [
    { id: "t1", name: "مریم محمدی", phone: "", specialty: "طراحی و دوخت" },
    { id: "t2", name: "سارا احمدی", phone: "", specialty: "طراحی گرافیک" },
    { id: "t3", name: "علی رضایی", phone: "", specialty: "حسابداری" },
  ];
  const day = new Intl.DateTimeFormat("fa-IR", { weekday: "long" }).format(
    new Date(),
  );
  d.classes = [
    {
      id: "cl1",
      name: "طراحی و دوخت · گروه الف",
      courseId: "c1",
      teacherId: "t1",
      days: [day],
      time: "09:00",
      end: "11:00",
      start: today(),
      sessions: 24,
    },
    {
      id: "cl2",
      name: "گرافیک · گروه صبح",
      courseId: "c2",
      teacherId: "t2",
      days: [day],
      time: "11:30",
      end: "13:00",
      start: today(),
      sessions: 18,
    },
    {
      id: "cl3",
      name: "حسابداری · گروه عصر",
      courseId: "c3",
      teacherId: "t3",
      days: [day],
      time: "15:00",
      end: "17:00",
      start: today(),
      sessions: 16,
    },
  ];
  const names = [
    "نگار محمدی",
    "آیدا کریمی",
    "فاطمه حسینی",
    "نازنین احمدی",
    "زهرا مرادی",
    "علی موسوی",
    "مهسا رضایی",
    "سارا کاظمی",
  ];
  d.students = names.map((name, i) => ({
    id: "s" + i,
    name,
    nationalId: "",
    phone: "",
    courseId: d.courses[i % 4].id,
    classId: i % 4 === 3 ? "" : d.classes[i % 3].id,
    plan: i % 3 === 0 ? "cash" : "installment",
    tuition: i % 3 === 0 ? d.courses[i % 4].cash : d.courses[i % 4].installment,
    joined: today(),
    notes: "پرونده نمایشی؛ اطلاعات واقعی نیست.",
    due: today(),
  }));
  d.students.forEach((s, i) => {
    d.transactions.push({
      id: "p" + i,
      kind: "income",
      studentId: s.id,
      teacherId: "",
      amount: i % 3 === 0 ? s.tuition : 2500000,
      date: today(),
      note: "پرداخت شهریه دوره",
      method: "کارت به کارت",
    });
  });
  d.transactions.push(
    {
      id: "e1",
      kind: "expense",
      studentId: "",
      teacherId: "",
      amount: 4200000,
      date: today(),
      note: "خرید تجهیزات آموزشی",
      method: "انتقال بانکی",
    },
    {
      id: "e2",
      kind: "teacher",
      studentId: "",
      teacherId: "t1",
      amount: 6000000,
      date: today(),
      note: "حق‌التدریس",
      method: "انتقال بانکی",
    },
  );
  // Keep each demo enrollment consistent with the course of its class.
  d.students.forEach((s) => {
    s.classId = d.classes.find((c) => c.courseId === s.courseId)?.id || "";
  });
  return d;
}
export function validData(x: unknown): x is Data {
  try {
    if (!x || typeof x !== "object") return false;
    const d = x as Data;
    const arrays = [
      "students",
      "courses",
      "teachers",
      "classes",
      "transactions",
      "sessions",
    ] as const;
    if (
      d.version !== 2 ||
      typeof d.demo !== "boolean" ||
      !arrays.every((k) => Array.isArray(d[k]))
    )
      return false;
    const strings = (o: unknown, keys: string[]) =>
      !!o &&
      typeof o === "object" &&
      keys.every((k) => typeof (o as Record<string, unknown>)[k] === "string");
    const integer = (n: unknown, min = 0) =>
      typeof n === "number" && Number.isSafeInteger(n) && n >= min;
    const date = (s: string) =>
      /^\d{4}-\d{2}-\d{2}$/.test(s) &&
      Number.isFinite(Date.parse(s + "T12:00:00Z"));
    const unique = (list: { id: string }[]) =>
      new Set(list.map((o) => o.id)).size === list.length &&
      list.every((o) => o.id.length > 0);
    if (
      !d.students.every(
        (s) =>
          strings(s, [
            "id",
            "name",
            "nationalId",
            "phone",
            "courseId",
            "classId",
            "plan",
            "joined",
            "due",
            "notes",
          ]) &&
          (s.deleted === undefined || typeof s.deleted === "boolean") &&
          (s.installments === undefined ||
            (Array.isArray(s.installments) &&
              s.plan === "installment" &&
              s.installments.length >= 1 &&
              s.installments.length <= 60 &&
              unique(s.installments) &&
              s.installments.every(
                (i) =>
                  strings(i, ["id", "due"]) &&
                  date(i.due) &&
                  integer(i.amount, 1),
              ) &&
              s.installments.reduce((n, i) => n + i.amount, 0) === s.tuition &&
              s.installments.every(
                (i, index, list) => !index || i.due >= list[index - 1].due,
              ))) &&
          integer(s.tuition) &&
          ["cash", "installment"].includes(s.plan) &&
          date(s.joined) &&
          (!s.due || date(s.due)),
      )
    )
      return false;
    if (
      !d.courses.every(
        (c) =>
          strings(c, ["id", "name", "color"]) &&
          integer(c.cash, 1) &&
          integer(c.installment, c.cash) &&
          integer(c.sessions, 1),
      )
    )
      return false;
    if (
      !d.teachers.every(
        (t) =>
          (t.deleted === undefined || typeof t.deleted === "boolean") &&
          strings(t, ["id", "name", "phone", "specialty"]) &&
          [t.nationalId, t.email, t.address, t.notes].every(
            (v) => v === undefined || typeof v === "string",
          ),
      )
    )
      return false;
    if (
      !d.classes.every(
        (c) =>
          strings(c, [
            "id",
            "name",
            "courseId",
            "teacherId",
            "time",
            "end",
            "start",
          ]) &&
          validClassDays(c.days) &&
          date(c.start) &&
          integer(c.sessions, 1) &&
          c.time < c.end,
      )
    )
      return false;
    if (
      !d.transactions.every(
        (t) =>
          strings(t, [
            "id",
            "kind",
            "studentId",
            "teacherId",
            "date",
            "note",
            "method",
          ]) &&
          ["income", "expense", "teacher"].includes(t.kind) &&
          (t.installmentId === undefined ||
            (typeof t.installmentId === "string" &&
              t.kind === "income" &&
              d.students.some(
                (s) =>
                  s.id === t.studentId &&
                  s.installments?.some((i) => i.id === t.installmentId),
              ))) &&
          integer(t.amount, 1) &&
          date(t.date),
      )
    )
      return false;
    if (
      !d.sessions.every(
        (s) =>
          strings(s, ["id", "classId", "date"]) &&
          date(s.date) &&
          s.marks &&
          typeof s.marks === "object" &&
          !Array.isArray(s.marks) &&
          Object.values(s.marks).every((m) =>
            ["حاضر", "غایب", "تأخیر", "غیبت موجه"].includes(m),
          ),
      )
    )
      return false;
    if (!arrays.every((k) => unique(d[k]))) return false;
    const exists = (list: { id: string }[], id: string) =>
      list.some((o) => o.id === id);
    return (
      d.students.every(
        (s) =>
          exists(d.courses, s.courseId) &&
          (!s.classId ||
            d.classes.some(
              (c) => c.id === s.classId && c.courseId === s.courseId,
            )),
      ) &&
      d.classes.every(
        (c) => exists(d.courses, c.courseId) && exists(d.teachers, c.teacherId),
      ) &&
      d.students.every(
        (s) =>
          !s.installments ||
          (paid(d, s.id) <= s.tuition &&
            s.installments.every(
              (i) =>
                d.transactions
                  .filter(
                    (t) =>
                      t.kind === "income" &&
                      t.studentId === s.id &&
                      t.installmentId === i.id,
                  )
                  .reduce((n, t) => n + t.amount, 0) <= i.amount,
            )),
      ) &&
      d.transactions.every(
        (t) =>
          (t.kind !== "income" || exists(d.students, t.studentId)) &&
          (t.kind !== "teacher" || exists(d.teachers, t.teacherId)),
      ) &&
      d.sessions.every(
        (s) =>
          exists(d.classes, s.classId) &&
          Object.keys(s.marks).every((id) => exists(d.students, id)),
      )
    );
  } catch {
    return false;
  }
}

export const weekdays = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];
export function validClassDays(days: unknown): days is string[] {
  return (
    Array.isArray(days) &&
    days.length > 0 &&
    days.length <= 7 &&
    new Set(days).size === days.length &&
    days.every((day) => typeof day === "string" && weekdays.includes(day))
  );
}
export function classOnDay(c: Pick<Classroom, "days">, day: string): boolean {
  return c.days.includes(day);
}
export function classesOverlap(
  a: Pick<Classroom, "days" | "teacherId" | "time" | "end">,
  b: Pick<Classroom, "days" | "teacherId" | "time" | "end">,
): boolean {
  return (
    a.teacherId === b.teacherId &&
    a.days.some((day) => b.days.includes(day)) &&
    a.time < b.end &&
    b.time < a.end
  );
}
/** Read v1 snapshots without mutating or overwriting them; next save writes v2. */
export function parseData(input: unknown): Data {
  let candidate = input;
  if (
    input &&
    typeof input === "object" &&
    "version" in input &&
    input.version === 1
  ) {
    const legacy = structuredClone(input) as Record<string, unknown>;
    if (!Array.isArray(legacy.classes))
      throw new Error("Invalid legacy classes");
    legacy.classes = legacy.classes.map((value: unknown) => {
      if (!value || typeof value !== "object")
        throw new Error("Invalid legacy class");
      const { day, ...rest } = value as Record<string, unknown>;
      // A v1 record may not contain a second, ambiguous schedule representation.
      if ("days" in rest) throw new Error("Ambiguous legacy schedule");
      return { ...rest, days: [day] };
    });
    candidate = { ...legacy, version: 2 };
  }
  if (!validData(candidate))
    throw new Error("Invalid or incompatible database");
  return candidate;
}
