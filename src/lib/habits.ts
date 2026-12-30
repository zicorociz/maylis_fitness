import { addDays, dateRange, maxDate, startOfWeek, type ISODate } from "./dates";
import { mean } from "./format";
import type { PlanCode, PlannedDay } from "./program";

export const HABITS = [
  { key: "breakfast", label: "Sarapan" },
  { key: "lunch", label: "Makan siang" },
  { key: "snack", label: "Camilan" },
  { key: "dinner", label: "Makan malam" },
  { key: "protein", label: "Mencapai target protein" },
  { key: "water", label: "Mencapai target air" },
  { key: "workout", label: "Olahraga sesuai jadwal" },
  { key: "sleep", label: "Tidur 7–9 jam" },
  { key: "screen", label: "Mengurangi HP sebelum tidur" },
] as const;
export type HabitKey = (typeof HABITS)[number]["key"];
export type MealType = "breakfast" | "lunch" | "snack" | "dinner";

export type SessionLite = {
  id: string;
  plan_code: PlanCode;
  plan_name: string;
  status: "in_progress" | "completed" | "stopped";
};

export type DayData = {
  date: ISODate;
  kcal: number;
  protein: number;
  water: number;
  cost: number;
  meals: Record<MealType, boolean>;
  overrides: Partial<Record<HabitKey, boolean>>;
  sessions: SessionLite[];
};

export const emptyDay = (date: ISODate): DayData => ({
  date,
  kcal: 0,
  protein: 0,
  water: 0,
  cost: 0,
  meals: { breakfast: false, lunch: false, snack: false, dinner: false },
  overrides: {},
  sessions: [],
});

export type HabitState = {
  key: HabitKey;
  label: string;
  done: boolean;
  /** Status yang dihitung dari catatan makan, air, dan latihan. */
  auto: boolean;
  /** false: tidak dihitung hari itu (jadwal istirahat, atau berhenti karena kondisi tubuh). */
  applicable: boolean;
  hint: string;
};

export type Targets = { protein_min: number; water_target_ml: number };

export function evaluateHabits(day: DayData, plan: PlannedDay, targets: Targets): HabitState[] {
  const completed = day.sessions.some((s) => s.status === "completed");
  const stopped = !completed && day.sessions.some((s) => s.status === "stopped");
  return HABITS.map(({ key, label }) => {
    let auto = false;
    let applicable = true;
    let hint = "";
    switch (key) {
      case "breakfast":
      case "lunch":
      case "snack":
      case "dinner":
        auto = day.meals[key];
        break;
      case "protein":
        auto = day.protein >= targets.protein_min;
        break;
      case "water":
        auto = day.water >= targets.water_target_ml;
        break;
      case "workout":
        auto = completed;
        hint = plan.label;
        if (plan.slot === "rest" || stopped) {
          applicable = false;
          hint = stopped ? "Istirahat dulu, tidak dihitung" : "Hari istirahat, tidak dihitung";
        }
        break;
      default:
        break;
    }
    return { key, label, auto, applicable, hint, done: day.overrides[key] ?? auto };
  });
}

/** Rasio 0–1 dari kebiasaan yang berlaku hari itu. */
export function habitRatio(states: HabitState[]): number {
  const list = states.filter((s) => s.applicable);
  return list.length ? list.filter((s) => s.done).length / list.length : 0;
}

export const ACTIVE_DAY = 0.5;

/**
 * Streak yang memaafkan: satu hari terlewat tidak memutus rangkaian,
 * dua hari berturut-turut baru memulai hitungan baru. Hari ini tidak pernah memutus.
 */
export function streak(ratios: { date: ISODate; ratio: number }[], today: ISODate) {
  const days = ratios.filter((r) => r.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  let run = 0;
  let missed = 0;
  let best = 0;
  for (const d of days) {
    if (d.ratio >= ACTIVE_DAY) {
      run++;
      missed = 0;
      best = Math.max(best, run);
    } else if (d.date !== today && ++missed >= 2) {
      run = 0;
    }
  }
  return { current: run, best };
}

/** Rata-rata minggu berjalan. Hari ini hanya ikut dihitung jika menaikkan rata-rata. */
export function weekConsistency(
  ratioOf: (date: ISODate) => number,
  today: ISODate,
  start: ISODate,
): number {
  const from = maxDate(startOfWeek(today), start);
  if (from > today) return 0;
  const past = dateRange(from, addDays(today, -1)).map(ratioOf);
  const withToday = mean([...past, ratioOf(today)]) ?? 0;
  return Math.max(withToday, mean(past) ?? 0);
}
