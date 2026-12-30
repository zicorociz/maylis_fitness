import { addDays, weekday, type ISODate } from "./dates";
import type { DayData } from "./habits";

export const REMINDERS = [
  { kind: "breakfast", label: "Sarapan", text: "Waktunya sarapan. Mulai hari dengan protein." },
  { kind: "lunch", label: "Makan siang", text: "Waktunya makan siang." },
  { kind: "snack", label: "Camilan", text: "Camilan kecil membantu mencapai target kalori." },
  { kind: "dinner", label: "Makan malam", text: "Waktunya makan malam." },
  { kind: "water", label: "Minum air", text: "Minum segelas air dulu, yuk." },
  {
    kind: "workout",
    label: "Olahraga",
    text: "Jadwal gerak hari ini menunggu. Sesuaikan dengan kondisi tubuh.",
  },
  {
    kind: "weigh",
    label: "Timbang berat badan",
    text: "Timbang setelah ke toilet dan sebelum makan.",
  },
  { kind: "sleep", label: "Tidur", text: "Saatnya bersiap tidur. Letakkan HP sebentar lagi." },
] as const;
export type ReminderKind = (typeof REMINDERS)[number]["kind"];
export type ReminderRow = { kind: ReminderKind; enabled: boolean; times: string[]; days: number[] };

/** Batas harian supaya notifikasi tidak berlebihan. */
export const DAILY_LIMIT = 8;
/** Pengingat yang terlewat lebih dari ini tidak ditampilkan lagi. */
const WINDOW_MINUTES = 20;

const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export type ReminderContext = {
  day: DayData;
  waterTarget: number;
  weighedToday: boolean;
  restDay: boolean;
};

/** Sudah dikerjakan, jadi tidak perlu diingatkan. */
export function alreadyDone(kind: ReminderKind, c: ReminderContext): boolean {
  switch (kind) {
    case "breakfast":
    case "lunch":
    case "snack":
    case "dinner":
      return c.day.meals[kind] || c.day.overrides[kind] === true;
    case "water":
      return c.day.water >= c.waterTarget;
    case "workout":
      return c.restDay || c.day.sessions.some((s) => s.status !== "in_progress");
    case "weigh":
      return c.weighedToday;
    default:
      return false;
  }
}

export const reminderId = (date: ISODate, kind: string, time: string) =>
  `${date}|${kind}|${time.slice(0, 5)}`;

export function dueReminders(
  rows: ReminderRow[],
  today: ISODate,
  nowMinutes: number,
  context: ReminderContext,
  fired: string[],
): { id: string; kind: ReminderKind; label: string; text: string }[] {
  const firedToday = fired.filter((id) => id.startsWith(today)).length;
  const due = rows.flatMap((r) => {
    if (!r.enabled || !r.days.includes(weekday(today)) || alreadyDone(r.kind, context)) return [];
    const info = REMINDERS.find((x) => x.kind === r.kind)!;
    return r.times
      .filter((t) => {
        const late = nowMinutes - minutes(t);
        return late >= 0 && late < WINDOW_MINUTES && !fired.includes(reminderId(today, r.kind, t));
      })
      .map((t) => ({
        id: reminderId(today, r.kind, t),
        kind: r.kind,
        label: info.label,
        text: info.text,
      }));
  });
  return due.slice(0, Math.max(0, DAILY_LIMIT - firedToday));
}

const ICS_DAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

/** Kalender dengan alarm berulang, supaya pengingat tetap berbunyi saat aplikasi ditutup. */
export function buildCalendar(
  rows: ReminderRow[],
  from: ISODate,
  days: number,
  stamp: Date,
): string {
  const until = addDays(from, days - 1).replaceAll("-", "");
  const dtstamp = stamp.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const events = rows
    .filter((r) => r.enabled)
    .flatMap((r) => {
      const info = REMINDERS.find((x) => x.kind === r.kind)!;
      let first = from;
      while (!r.days.includes(weekday(first))) first = addDays(first, 1);
      return r.times.map((t) => {
        const hhmm = t.slice(0, 5).replace(":", "");
        return [
          "BEGIN:VEVENT",
          `UID:${r.kind}-${hhmm}@mybody-journey`,
          `DTSTAMP:${dtstamp}`,
          `DTSTART:${first.replaceAll("-", "")}T${hhmm}00`,
          "DURATION:PT10M",
          `RRULE:FREQ=WEEKLY;BYDAY=${[...r.days]
            .sort()
            .map((d) => ICS_DAYS[d - 1])
            .join(",")};UNTIL=${until}T235959`,
          `SUMMARY:${info.label}`,
          `DESCRIPTION:${info.text.replaceAll(",", "\\,")}`,
          "BEGIN:VALARM",
          "ACTION:DISPLAY",
          `DESCRIPTION:${info.label}`,
          "TRIGGER:PT0M",
          "END:VALARM",
          "END:VEVENT",
        ].join("\r\n");
      });
    });
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MyBody Journey//ID",
      "CALSCALE:GREGORIAN",
      ...events,
      "END:VCALENDAR",
    ].join("\r\n") + "\r\n"
  );
}
