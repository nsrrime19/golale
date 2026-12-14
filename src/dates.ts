import {
  toJalaali,
  toGregorian,
  isValidJalaaliDate,
  jalaaliMonthLength,
} from "jalaali-js";
export const persianMonths = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];
export function isoToJalali(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return toJalaali(y, m, d);
}
export function jalaliToIso(year: number, month: number, day: number): string {
  if (!isValidJalaaliDate(year, month, day))
    throw new Error("Invalid Persian date");
  const { gy, gm, gd } = toGregorian(year, month, day);
  return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}
export { jalaaliMonthLength };
