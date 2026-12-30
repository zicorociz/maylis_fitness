import { addDays, dateRange, maxDate, minDate, startOfWeek, type ISODate } from "./dates";
import { mean, dec, kg, num, signed } from "./format";
import type { WeightPoint } from "./body";
import type { DayData } from "./habits";
import type { PlannedDay } from "./program";
import { exerciseHistory, unit, type SetLog } from "./workout";

export type RepProgress = {
  slug: string;
  name: string;
  unit: string;
  before: number | null;
  now: number;
};

export type WeeklyReport = {
  from: ISODate;
  to: ISODate;
  /** Minggu ini belum berakhir. */
  running: boolean;
  weightStart: number | null;
  weightEnd: number | null;
  weightChange: number | null;
  avgKcal: number | null;
  avgProtein: number | null;
  loggedDays: number;
  days: number;
  sessionsDone: number;
  sessionsPlanned: number;
  sessionsStopped: number;
  habitRatio: number;
  reps: RepProgress[];
  highlights: string[];
  recommendations: string[];
};

export type ReportInput = {
  weekOf: ISODate;
  today: ISODate;
  start: ISODate;
  weights: WeightPoint[];
  dayOf: (date: ISODate) => DayData;
  ratioOf: (date: ISODate) => number;
  planOf: (date: ISODate) => PlannedDay;
  sets: SetLog[];
  targets: { kcal_min: number; kcal_max: number; protein_min: number; water_target_ml: number };
};

export function weeksSince(start: ISODate, today: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let w = startOfWeek(start); w <= today; w = addDays(w, 7)) out.unshift(w);
  return out;
}

export function weeklyReport(input: ReportInput): WeeklyReport {
  const { today, start, targets } = input;
  const monday = startOfWeek(input.weekOf);
  const sunday = addDays(monday, 6);
  const from = maxDate(monday, start);
  const running = sunday >= today;
  const dates = from <= minDate(sunday, today) ? dateRange(from, minDate(sunday, today)) : [];
  const days = dates.map(input.dayOf);

  const inWeek = input.weights.filter((w) => w.log_date >= from && w.log_date <= sunday);
  const before = input.weights.filter((w) => w.log_date < from).at(-1);
  const weightEnd = inWeek.at(-1)?.weight_kg ?? null;
  const weightStart = inWeek.length > 1 ? inWeek[0].weight_kg : (before?.weight_kg ?? weightEnd);
  const weightChange =
    weightEnd !== null && weightStart !== null && (inWeek.length > 1 || before)
      ? weightEnd - weightStart
      : null;

  const logged = days.filter((d) => d.kcal > 0);
  const avgKcal = mean(logged.map((d) => d.kcal));
  const avgProtein = mean(logged.map((d) => d.protein));
  const planned = dateRange(from, sunday).filter((d) => input.planOf(d).slot !== "rest").length;
  const done = days.filter((d) => d.sessions.some((s) => s.status === "completed")).length;
  const stopped = days.filter(
    (d) =>
      d.sessions.some((s) => s.status === "stopped") &&
      !d.sessions.some((s) => s.status === "completed"),
  ).length;
  const habitRatio = mean(dates.map(input.ratioOf)) ?? 0;

  const weekSets = input.sets.filter((s) => s.session_date >= from && s.session_date <= sunday);
  const priorSets = input.sets.filter((s) => s.session_date < from);
  const reps: RepProgress[] = [...new Map(weekSets.map((s) => [s.exercise_slug, s])).values()]
    .filter((s) => s.value > 0)
    .map((s) => ({
      slug: s.exercise_slug,
      name: s.exercise_name,
      unit: unit(s.metric),
      now: Math.max(...exerciseHistory(weekSets, s.exercise_slug).map((p) => p.best)),
      before: exerciseHistory(priorSets, s.exercise_slug).at(-1)?.best ?? null,
    }));
  const improved = reps.filter((r) => r.before !== null && r.now > r.before);

  const highlights: string[] = [];
  if (weightChange !== null && weightChange > 0)
    highlights.push(`Berat badan bergerak ${signed(weightChange)} kg minggu ini.`);
  if (done > 0) highlights.push(`${done} sesi olahraga selesai dari ${planned} yang dijadwalkan.`);
  if (improved.length)
    highlights.push(
      `Repetisi naik di ${improved.length} gerakan, misalnya ${improved[0].name} (${improved[0].before} → ${improved[0].now} ${improved[0].unit}).`,
    );
  if (avgProtein !== null && avgProtein >= targets.protein_min)
    highlights.push(`Rata-rata protein ${dec(avgProtein)} g sudah memenuhi target.`);
  if (habitRatio >= 0.7)
    highlights.push(`Kebiasaan sehat terjaga ${Math.round(habitRatio * 100)}% sepanjang minggu.`);
  if (!highlights.length)
    highlights.push(
      "Minggu ini belum banyak catatan, dan itu tidak apa-apa. Satu catatan kecil hari ini sudah jadi awal yang baik.",
    );

  const recommendations: string[] = [];
  if (stopped > 0)
    recommendations.push(
      "Ada latihan yang dihentikan karena kondisi tubuh. Mulai lagi dengan ringan, dan periksakan diri jika nyeri menetap.",
    );
  if (logged.length < Math.min(5, dates.length))
    recommendations.push(
      `Makanan tercatat ${logged.length} dari ${dates.length} hari. Coba catat minimal 5 hari; pakai favorit atau salin menu kemarin supaya cepat.`,
    );
  else if (avgKcal !== null && avgKcal < targets.kcal_min)
    recommendations.push(
      `Rata-rata kalori ${num(avgKcal)} kkal, kurang sekitar ${num(targets.kcal_min - avgKcal)} kkal dari target. Tambahkan satu camilan padat gizi, misalnya susu dan pisang.`,
    );
  else if (avgKcal !== null && avgKcal > targets.kcal_max * 1.1)
    recommendations.push(
      `Rata-rata kalori ${num(avgKcal)} kkal, di atas rentang target. Cukup kembali ke porsi biasa, tidak perlu mengurangi drastis.`,
    );
  if (logged.length >= 3 && avgProtein !== null && avgProtein < targets.protein_min)
    recommendations.push(
      `Protein rata-rata ${dec(avgProtein)} g. Tambahan satu telur dan satu potong tempe memberi sekitar 16 g.`,
    );
  if (done < Math.ceil(planned / 2) && !running && stopped === 0)
    recommendations.push(
      "Pilih dua hari latihan yang paling realistis minggu depan dan mulai dari sana.",
    );
  if (inWeek.length < 2)
    recommendations.push(
      "Timbang 2–3 kali minggu depan, pagi sebelum makan, supaya tren lebih jelas.",
    );
  else if (weightChange !== null && weightChange > 0.5)
    recommendations.push(
      `Naik ${kg(weightChange)} kg dalam seminggu bisa jadi fluktuasi air. Lihat tren dua minggu sebelum mengubah apa pun.`,
    );
  if (!recommendations.length)
    recommendations.push(
      "Pertahankan ritme ini. Coba tambah 1–2 repetisi pada gerakan yang sudah terasa ringan.",
    );

  return {
    from,
    to: sunday,
    running,
    weightStart,
    weightEnd,
    weightChange,
    avgKcal,
    avgProtein,
    loggedDays: logged.length,
    days: dates.length,
    sessionsDone: done,
    sessionsPlanned: planned,
    sessionsStopped: stopped,
    habitRatio,
    reps,
    highlights,
    recommendations: recommendations.slice(0, 3),
  };
}
