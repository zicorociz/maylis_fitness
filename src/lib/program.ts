import { addDays, diffDays, weekday, type ISODate } from "./dates";

export const PROGRAM_DAYS = 90;

export type Slot = "strength" | "walk" | "mobility" | "rest";
export type PlanCode = "A" | "B" | "WALK" | "MOBILITY";
export type ScheduleRow = { weekday: number; slot: Slot; duration_min: number | null };
export type PlannedDay = {
  slot: Slot;
  code: PlanCode | null;
  label: string;
  duration: number | null;
};

export const PHASES = [
  {
    id: 1,
    name: "Adaptation",
    from: 1,
    to: 30,
    summary: "Bangun rutinitas dulu. Hasil menyusul.",
    focus: [
      "Biasakan makan teratur",
      "Penuhi kebutuhan protein",
      "Pelajari teknik olahraga",
      "Bentuk rutinitas tidur",
      "Mulai catat berat badan",
    ],
  },
  {
    id: 2,
    name: "Progress",
    from: 31,
    to: 60,
    summary: "Tambah tantangan sedikit demi sedikit.",
    focus: [
      "Tingkatkan repetisi dan set latihan",
      "Pertahankan asupan nutrisi",
      "Evaluasi kenaikan berat badan",
      "Tingkatkan kekuatan tubuh",
      "Jaga konsistensi",
    ],
  },
  {
    id: 3,
    name: "Evaluation",
    from: 61,
    to: 90,
    summary: "Lihat sejauh apa Anda melangkah, lalu tentukan arah berikutnya.",
    focus: [
      "Evaluasi perubahan berat badan",
      "Bandingkan ukuran tubuh",
      "Evaluasi peningkatan kekuatan",
      "Tinjau pola makan",
      "Tentukan target berikutnya",
    ],
  },
] as const;

/** Hari ke-1 adalah tanggal mulai. Nilai bisa < 1 (belum mulai) atau > 90 (selesai). */
export const programDay = (start: ISODate, date: ISODate) => diffDays(start, date) + 1;
export const dateOfDay = (start: ISODate, day: number) => addDays(start, day - 1);
export const phaseOf = (day: number) => PHASES.find((p) => day <= p.to) ?? PHASES[2];

/**
 * Hari latihan kekuatan dirotasi A, B, A, B … dihitung dari tanggal mulai.
 * Dengan tiga hari per minggu hasilnya A-B-A lalu B-A-B, jadi porsinya seimbang.
 */
export function plannedDay(date: ISODate, start: ISODate, schedule: ScheduleRow[]): PlannedDay {
  const row = schedule.find((r) => r.weekday === weekday(date));
  const slot = row?.slot ?? "rest";
  const duration = row?.duration_min ?? null;
  if (slot === "rest") return { slot, code: null, label: "Istirahat", duration: null };
  if (slot === "walk")
    return {
      slot,
      code: "WALK",
      label: `Jalan kaki ${duration ?? 20} menit`,
      duration: duration ?? 20,
    };
  if (slot === "mobility")
    return {
      slot,
      code: "MOBILITY",
      label: `Mobility ${duration ?? 10} menit`,
      duration: duration ?? 10,
    };

  const days = Math.max(0, diffDays(start, date));
  const strengthDays = new Set(schedule.filter((r) => r.slot === "strength").map((r) => r.weekday));
  let index = Math.floor(days / 7) * strengthDays.size;
  for (let i = 0; i < days % 7; i++) if (strengthDays.has(weekday(addDays(start, i)))) index++;
  const code = index % 2 === 0 ? "A" : "B";
  return { slot, code, label: `Workout ${code}`, duration: null };
}
