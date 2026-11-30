import { recordsText as text } from "config/recordsText";

const pad = (value: number) => String(value).padStart(2, "0");

export function formatMonth(year: number, month: number) {
  return `${year}-${pad(month)}`;
}

export function monthLabel(month: string) {
  return (
    text.year(Number(month.slice(0, 4))) + text.month(Number(month.slice(5)))
  );
}

export function dateLabel(date: string, today: string) {
  const day = new Date(date + "T00:00:00Z");
  return (
    text.month(day.getUTCMonth() + 1) +
    text.day(day.getUTCDate()) +
    " " +
    text.weekday(text.weekdays[day.getUTCDay()]) +
    (date === today ? text.todaySuffix : "")
  );
}

export function fullDateLabel(date: string) {
  return monthLabel(date.slice(0, 7)) + text.day(Number(date.slice(8)));
}

export function buildCalendarDays(month: string): (string | null)[] {
  const first = new Date(month + "-01T00:00:00Z");
  const end = new Date(first);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return [
    ...Array<null>(first.getUTCDay()).fill(null),
    ...Array.from(
      { length: end.getUTCDate() },
      (_, index) => month + "-" + pad(index + 1),
    ),
  ];
}

export function isFutureDate(date: string, today: string) {
  return date > today;
}
