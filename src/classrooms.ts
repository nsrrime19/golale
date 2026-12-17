import { type Data, type Classroom, classesOverlap } from "./model";
export function updateClassroom(data: Data, next: Classroom): Data {
  const previous = data.classes.find((c) => c.id === next.id);
  if (!previous) throw Error("کلاس مورد نظر پیدا نشد.");
  if (
    data.students.some(
      (s) => s.classId === next.id && s.courseId !== next.courseId,
    )
  )
    throw Error(
      "این کلاس هنرجوی ثبت‌نام‌شده دارد؛ رشته آن را نمی‌توان تغییر داد.",
    );
  // Imported/older timetables may already overlap. Do not prevent fixing a name,
  // notes or session count because of a pre-existing conflict.
  if (
    data.classes.some(
      (c) =>
        c.id !== next.id &&
        classesOverlap(c, next) &&
        !classesOverlap(c, previous),
    )
  )
    throw Error("برنامهٔ جدید با کلاس دیگری از همین استاد تداخل دارد.");
  return {
    ...data,
    classes: data.classes.map((c) => (c.id === next.id ? next : c)),
  };
}
