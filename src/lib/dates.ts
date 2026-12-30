/** Semua tanggal catatan memakai string lokal "YYYY-MM-DD" supaya tidak bergeser karena zona waktu. */
export type ISODate = string;

const pad = (n: number) => String(n).padStart(2, "0");

export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const todayISO = (now = new Date()) => toISO(now);

const toUTC = (iso: ISODate) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

export function addDays(iso: ISODate, days: number): ISODate {
  return new Date(toUTC(iso) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Selisih hari b - a. */
export const diffDays = (a: ISODate, b: ISODate) => Math.round((toUTC(b) - toUTC(a)) / 86_400_000);

/** ISO weekday: 1 = Senin … 7 = Minggu. */
export const weekday = (iso: ISODate) => new Date(toUTC(iso)).getUTCDay() || 7;

export const startOfWeek = (iso: ISODate) => addDays(iso, 1 - weekday(iso));

export function dateRange(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

export const maxDate = (a: ISODate, b: ISODate) => (a > b ? a : b);
export const minDate = (a: ISODate, b: ISODate) => (a < b ? a : b);

const fmt = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("id-ID", { ...options, timeZone: "UTC" });
  return (iso: ISODate) => f.format(toUTC(iso));
};

export const formatLong = fmt({ weekday: "long", day: "numeric", month: "long" });
export const formatFull = fmt({ day: "numeric", month: "long", year: "numeric" });
export const formatShort = fmt({ day: "numeric", month: "short" });
export const formatMonth = fmt({ month: "long", year: "numeric" });

export const WEEKDAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"] as const;
export const WEEKDAYS_SHORT = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

export function relativeDay(iso: ISODate, today = todayISO()): string {
  const d = diffDays(today, iso);
  if (d === 0) return "Hari ini";
  if (d === -1) return "Kemarin";
  return formatLong(iso);
}
