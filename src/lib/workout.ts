import type { ISODate } from "./dates";

export type SetLog = {
  session_id: string;
  session_date: ISODate;
  exercise_slug: string;
  exercise_name: string;
  metric: "reps" | "seconds";
  set_number: number;
  value: number;
  difficulty: "easy" | "ok" | "hard";
};

export type ExerciseTarget = {
  slug: string;
  metric: "reps" | "seconds";
  target_min: number;
  target_max: number;
};

export const unit = (metric: "reps" | "seconds") => (metric === "reps" ? "rep" : "detik");

export function targetText(e: ExerciseTarget & { side_label: string }): string {
  const range =
    e.target_min === e.target_max ? `${e.target_min}` : `${e.target_min}–${e.target_max}`;
  return `${range} ${unit(e.metric)}${e.side_label ? ` ${e.side_label}` : ""}`;
}

export type ExercisePoint = {
  session_id: string;
  date: ISODate;
  best: number;
  total: number;
  sets: number;
};

/** Satu titik per sesi: set terbaik dan total, urut tanggal. */
export function exerciseHistory(logs: SetLog[], slug: string): ExercisePoint[] {
  const map = new Map<string, ExercisePoint>();
  for (const l of logs) {
    if (l.exercise_slug !== slug || l.value <= 0) continue;
    const p = map.get(l.session_id) ?? {
      session_id: l.session_id,
      date: l.session_date,
      best: 0,
      total: 0,
      sets: 0,
    };
    p.best = Math.max(p.best, l.value);
    p.total += l.value;
    p.sets++;
    map.set(l.session_id, p);
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function lastSessions(logs: SetLog[], slug: string, count: number): SetLog[][] {
  const history = exerciseHistory(logs, slug).slice(-count);
  return history.map((h) =>
    logs.filter((l) => l.session_id === h.session_id && l.exercise_slug === slug && l.value > 0),
  );
}

/** Dua sesi terakhir mencapai batas atas di semua set (minimal 2) tanpa terasa berat. */
export function readyToProgress(logs: SetLog[], e: ExerciseTarget): boolean {
  const last = lastSessions(logs, e.slug, 2);
  return (
    last.length === 2 &&
    last.every(
      (sets) =>
        sets.length >= 2 && sets.every((s) => s.value >= e.target_max && s.difficulty !== "hard"),
    )
  );
}

export const progressStep = (metric: "reps" | "seconds") => (metric === "reps" ? 2 : 5);

/** Siap 3 set: lewat minggu pertama dan dua sesi kekuatan terakhir memenuhi target minimum tanpa set berat. */
export function readyForMoreSets(input: {
  day: number;
  sets: number;
  logs: SetLog[];
  exercises: ExerciseTarget[];
}): boolean {
  if (input.day <= 7 || input.sets >= 3) return false;
  const bySlug = new Map(input.exercises.map((e) => [e.slug, e]));
  const sessions = new Map<string, SetLog[]>();
  for (const l of input.logs) {
    if (!bySlug.has(l.exercise_slug)) continue;
    sessions.set(l.session_id, [...(sessions.get(l.session_id) ?? []), l]);
  }
  const last = [...sessions.values()]
    .sort((a, b) => a[0].session_date.localeCompare(b[0].session_date))
    .slice(-2);
  return (
    last.length === 2 &&
    last.every((sets) => {
      const slugs = new Set(sets.map((s) => s.exercise_slug));
      return (
        slugs.size >= 4 &&
        sets.every(
          (s) => s.difficulty !== "hard" && s.value >= bySlug.get(s.exercise_slug)!.target_min,
        )
      );
    })
  );
}
