import { type Data, type Classroom, today } from "./model";
export function classProgress(data: Data, c: Classroom, on = today()) {
  const completed = new Set(
    data.sessions
      .filter((s) => s.classId === c.id && s.date <= on)
      .map((s) => s.date),
  ).size;
  const remaining = Math.max(0, c.sessions - completed);
  const status =
    remaining === 0 ? "completed" : c.start > on ? "upcoming" : "active";
  return {
    completed,
    remaining,
    status,
    percent: Math.min(100, Math.round((completed / c.sessions) * 100)),
  };
}
export function teacherClasses(data: Data, id: string, on = today()) {
  return data.classes
    .filter((c) => c.teacherId === id)
    .map((c) => ({ ...c, progress: classProgress(data, c, on) }));
}
