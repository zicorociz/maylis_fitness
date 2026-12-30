import { describe, expect, it } from "vitest";
import { milestoneRecord, weeklyTrend, weightAdvice, weightProgress } from "@/lib/body";
import { addDays, dateRange, diffDays, startOfWeek, toISO, weekday } from "@/lib/dates";
import { niceTicks, parseNumber, signed } from "@/lib/format";
import { zNumber, zOptionalNumber } from "@/lib/forms";
import {
  emptyDay,
  evaluateHabits,
  habitRatio,
  streak,
  weekConsistency,
  type DayData,
} from "@/lib/habits";
import { phaseOf, plannedDay, programDay, type ScheduleRow } from "@/lib/program";
import { alreadyDone, buildCalendar, dueReminders, type ReminderRow } from "@/lib/reminders";
import { weeklyReport, weeksSince } from "@/lib/report";
import { exerciseHistory, readyForMoreSets, readyToProgress, type SetLog } from "@/lib/workout";

const SCHEDULE: ScheduleRow[] = (
  ["strength", "walk", "strength", "mobility", "strength", "walk", "rest"] as const
).map((slot, i) => ({
  weekday: i + 1,
  slot,
  duration_min: slot === "walk" ? (i === 1 ? 20 : 25) : null,
}));
const MONDAY = "2026-01-05";
const TARGETS = { kcal_min: 1900, kcal_max: 2100, protein_min: 65, water_target_ml: 2000 };
const day = (date: string, patch: Partial<DayData> = {}): DayData => ({
  ...emptyDay(date),
  ...patch,
});
const plan = (date: string) => plannedDay(date, MONDAY, SCHEDULE);

describe("tanggal", () => {
  it("tidak bergeser melewati bulan, tahun, dan tahun kabisat", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(diffDays("2026-01-01", "2026-04-01")).toBe(90);
    expect(weekday("2026-01-04")).toBe(7);
    expect(startOfWeek("2026-01-04")).toBe("2025-12-29");
    expect(toISO(new Date(2026, 0, 5, 0, 5))).toBe("2026-01-05");
  });
});

describe("angka", () => {
  it("menerima koma atau titik dan menolak yang lain", () => {
    expect(parseNumber("46,5")).toBe(46.5);
    expect(parseNumber(" 46.5 ")).toBe(46.5);
    for (const bad of ["", "abc", "-3", "1.000,5", "1e5", "4 6"])
      expect(parseNumber(bad)).toBeNull();
    expect(signed(0.5)).toBe("+0,5");
    expect(signed(-0.5)).toBe("−0,5");
    expect(signed(0.001)).toBe("0,0");
  });
  it("memberi pesan yang jelas", () => {
    const s = zNumber("Berat badan", 25, 250);
    expect(s.safeParse("").error?.issues[0].message).toBe("Berat badan wajib diisi.");
    expect(s.safeParse("10").error?.issues[0].message).toBe("Berat badan harus antara 25 dan 250.");
    expect(zOptionalNumber("Biaya", 0, 10).parse("")).toBeNull();
    expect(zOptionalNumber("Biaya", 0, 10).safeParse("11").success).toBe(false);
  });
});

describe("program", () => {
  it("memetakan hari ke fase", () => {
    expect(programDay(MONDAY, MONDAY)).toBe(1);
    expect([1, 30, 31, 60, 61, 90, 120].map((d) => phaseOf(d).id)).toEqual([1, 1, 2, 2, 3, 3, 3]);
  });
  it("mengikuti jadwal awal dan merotasi A/B antarminggu", () => {
    const week = (n: number) =>
      dateRange(addDays(MONDAY, n * 7), addDays(MONDAY, n * 7 + 6)).map((d) => plan(d).label);
    expect(week(0)).toEqual([
      "Workout A",
      "Jalan kaki 20 menit",
      "Workout B",
      "Mobility 10 menit",
      "Workout A",
      "Jalan kaki 25 menit",
      "Istirahat",
    ]);
    expect(week(1).filter((l) => l.startsWith("Workout"))).toEqual([
      "Workout B",
      "Workout A",
      "Workout B",
    ]);
    const codes = dateRange(MONDAY, addDays(MONDAY, 83)).map((d) => plan(d).code);
    expect(codes.filter((c) => c === "A")).toHaveLength(18);
    expect(codes.filter((c) => c === "B")).toHaveLength(18);
  });
  it("mulai dari Workout A walau program dimulai tengah minggu", () => {
    const wed = "2026-01-07";
    const codes = [wed, "2026-01-09", "2026-01-12", "2026-01-14"].map(
      (d) => plannedDay(d, wed, SCHEDULE).code,
    );
    expect(codes).toEqual(["A", "B", "A", "B"]);
  });
});

describe("kebiasaan", () => {
  it("mencentang otomatis dari catatan, dan centang manual menang", () => {
    const d = day(MONDAY, {
      protein: 66,
      water: 1500,
      meals: { breakfast: true, lunch: false, snack: false, dinner: false },
      overrides: { water: true, breakfast: false },
    });
    const done = evaluateHabits(d, plan(MONDAY), TARGETS)
      .filter((h) => h.done)
      .map((h) => h.key);
    expect(done).toEqual(["protein", "water"]);
  });
  it("tidak menghitung olahraga di hari istirahat atau saat berhenti karena kondisi tubuh", () => {
    const at = (date: string, status?: "completed" | "stopped") =>
      evaluateHabits(
        day(date, {
          sessions: status ? [{ id: "1", plan_code: "A", plan_name: "A", status }] : [],
        }),
        plan(date),
        TARGETS,
      ).find((h) => h.key === "workout")!;
    expect(at(addDays(MONDAY, 6)).applicable).toBe(false);
    expect(at(MONDAY, "stopped").applicable).toBe(false);
    expect(at(MONDAY).applicable).toBe(true);
    expect(at(MONDAY, "completed").done).toBe(true);
  });
  it("rasio memakai kebiasaan yang berlaku saja", () => {
    const sunday = addDays(MONDAY, 6);
    const all = Object.fromEntries(
      ["breakfast", "lunch", "snack", "dinner", "protein", "water", "sleep", "screen"].map((k) => [
        k,
        true,
      ]),
    );
    expect(habitRatio(evaluateHabits(day(sunday, { overrides: all }), plan(sunday), TARGETS))).toBe(
      1,
    );
  });
  it("satu hari terlewat tidak memutus streak, dua hari memutus", () => {
    const run = (pattern: number[]) =>
      streak(
        pattern.map((ratio, i) => ({ date: addDays(MONDAY, i), ratio })),
        addDays(MONDAY, pattern.length - 1),
      );
    expect(run([1, 1, 0, 1, 1])).toEqual({ current: 4, best: 4 });
    expect(run([1, 1, 0, 0, 1])).toEqual({ current: 1, best: 2 });
    expect(run([1, 1, 0])).toEqual({ current: 2, best: 2 });
    expect(run([1, 0, 0])).toEqual({ current: 1, best: 1 });
    expect(run([0])).toEqual({ current: 0, best: 0 });
  });
  it("hari ini tidak menurunkan konsistensi mingguan", () => {
    const wed = addDays(MONDAY, 2);
    expect(weekConsistency((d) => (d === wed ? 0 : 0.8), wed, MONDAY)).toBeCloseTo(0.8);
    expect(weekConsistency((d) => (d === wed ? 1 : 0.5), wed, MONDAY)).toBeCloseTo(2 / 3);
    expect(weekConsistency(() => 0.4, MONDAY, MONDAY)).toBeCloseTo(0.4);
  });
});

describe("berat badan", () => {
  const p = { start_weight_kg: 60, target_1_kg: 62, target_2_kg: 64, target_long_kg: 67 };
  it("menghitung progres ke target berikutnya", () => {
    expect(weightProgress(61, p)).toMatchObject({
      next: { kg: 62 },
      ratio: 0.5,
      change: 1,
      remaining: 1,
    });
    expect(weightProgress(62, p)).toMatchObject({ next: { kg: 64 }, ratio: 0.5 });
    expect(weightProgress(59, p).ratio).toBe(0);
    expect(weightProgress(67, p)).toMatchObject({ next: null, ratio: 1 });
  });

  const today = addDays(MONDAY, 20);
  const series = (perWeek: number) =>
    [14, 12, 9, 7, 5, 2, 0].map((ago) => ({
      log_date: addDays(today, -ago),
      weight_kg: 60 + (perWeek * (14 - ago)) / 7,
    }));
  const advise = (perWeek: number, kcal14: number[], adjustedOn: string | null = null) =>
    weightAdvice({
      today,
      weights: series(perWeek),
      kcal14,
      kcalMin: 1900,
      adjustedOn,
      allTargetsReached: false,
    });
  const full = Array<number>(14).fill(2000);

  it("membaca tren per minggu", () => {
    expect(weeklyTrend(series(0.2))).toBeCloseTo(0.2);
    expect(weeklyTrend([{ log_date: today, weight_kg: 60 }])).toBeNull();
  });
  it("menyarankan tambahan kalori hanya bila stagnan, tercatat rapi, dan target sudah tercapai", () => {
    expect(advise(0, full)).toMatchObject({ status: "plateau", suggestKcal: 150 });
    expect(advise(0, [...Array<number>(8).fill(0), ...Array<number>(6).fill(2000)])).toMatchObject({
      status: "plateau",
      suggestKcal: null,
    });
    expect(advise(0, Array<number>(14).fill(1500))).toMatchObject({
      status: "plateau",
      suggestKcal: null,
    });
    expect(advise(0, full, addDays(today, -5))).toMatchObject({
      status: "adjusted",
      suggestKcal: null,
    });
    expect(advise(0, full, addDays(today, -14))).toMatchObject({
      status: "plateau",
      suggestKcal: 150,
    });
  });
  it("mengenali kenaikan sesuai panduan, pelan, dan terlalu cepat", () => {
    expect(advise(0.2, full).status).toBe("on_track");
    expect(advise(0.07, full).status).toBe("slow");
    expect(advise(0.6, full).status).toBe("fast");
  });
  it("menunggu data yang cukup", () => {
    expect(
      weightAdvice({
        today,
        weights: series(0).slice(-3),
        kcal14: full,
        kcalMin: 1900,
        adjustedOn: null,
        allTargetsReached: false,
      }).status,
    ).toBe("collecting");
  });
  it("memilih catatan terdekat untuk hari 1/30/60/90", () => {
    const records = [0, 26, 31, 50].map((n) => ({ log_date: addDays(MONDAY, n) }));
    expect(milestoneRecord(records, MONDAY, 1)?.log_date).toBe(MONDAY);
    expect(milestoneRecord(records, MONDAY, 30)?.log_date).toBe(addDays(MONDAY, 31));
    expect(milestoneRecord(records, MONDAY, 60)).toBeNull();
  });
});

const sets = (
  session: string,
  date: string,
  values: number[],
  slug = "squat",
  difficulty: SetLog["difficulty"] = "ok",
): SetLog[] =>
  values.map((value, i) => ({
    session_id: session,
    session_date: date,
    exercise_slug: slug,
    exercise_name: slug,
    metric: "reps",
    set_number: i + 1,
    value,
    difficulty,
  }));

describe("latihan", () => {
  const squat = { slug: "squat", metric: "reps" as const, target_min: 8, target_max: 12 };
  it("merangkum set terbaik per sesi urut tanggal", () => {
    const logs = [...sets("b", "2026-01-09", [10, 9]), ...sets("a", "2026-01-05", [8, 8])];
    expect(exerciseHistory(logs, "squat")).toEqual([
      { session_id: "a", date: "2026-01-05", best: 8, total: 16, sets: 2 },
      { session_id: "b", date: "2026-01-09", best: 10, total: 19, sets: 2 },
    ]);
  });
  it("menaikkan target hanya setelah dua sesi penuh yang tidak berat", () => {
    const a = sets("a", "2026-01-05", [12, 12]);
    expect(readyToProgress(a, squat)).toBe(false);
    expect(readyToProgress([...a, ...sets("b", "2026-01-09", [12, 13])], squat)).toBe(true);
    expect(readyToProgress([...a, ...sets("b", "2026-01-09", [12, 11])], squat)).toBe(false);
    expect(
      readyToProgress([...a, ...sets("b", "2026-01-09", [12, 12], "squat", "hard")], squat),
    ).toBe(false);
  });
  it("menyarankan 3 set setelah minggu pertama", () => {
    const slugs = ["squat", "b", "c", "d"];
    const exercises = slugs.map((slug) => ({ ...squat, slug }));
    const logs = ["s1", "s2"].flatMap((s, i) =>
      slugs.flatMap((slug) => sets(s, addDays(MONDAY, i * 4), [9, 9], slug)),
    );
    expect(readyForMoreSets({ day: 8, sets: 2, logs, exercises })).toBe(true);
    expect(readyForMoreSets({ day: 7, sets: 2, logs, exercises })).toBe(false);
    expect(readyForMoreSets({ day: 8, sets: 3, logs, exercises })).toBe(false);
    expect(
      readyForMoreSets({ day: 8, sets: 2, logs: logs.map((l) => ({ ...l, value: 5 })), exercises }),
    ).toBe(false);
  });
});

describe("laporan mingguan", () => {
  const base = {
    today: addDays(MONDAY, 9),
    start: MONDAY,
    weights: [
      { log_date: MONDAY, weight_kg: 60 },
      { log_date: addDays(MONDAY, 5), weight_kg: 60.2 },
      { log_date: addDays(MONDAY, 8), weight_kg: 60.3 },
    ],
    ratioOf: () => 0.75,
    planOf: plan,
    sets: [...sets("a", MONDAY, [8, 8]), ...sets("b", addDays(MONDAY, 7), [10, 9])],
    targets: TARGETS,
    dayOf: (d: string) =>
      d <= addDays(MONDAY, 4)
        ? day(d, {
            kcal: 2000,
            protein: 70,
            sessions: [{ id: d, plan_code: "A", plan_name: "A", status: "completed" }],
          })
        : day(d),
  };
  it("menghitung minggu lengkap tanpa memasukkan hari kosong ke rata-rata", () => {
    const r = weeklyReport({ ...base, weekOf: MONDAY });
    expect(r).toMatchObject({
      running: false,
      weightStart: 60,
      weightEnd: 60.2,
      avgKcal: 2000,
      avgProtein: 70,
      loggedDays: 5,
      days: 7,
      sessionsDone: 5,
      sessionsPlanned: 6,
      habitRatio: 0.75,
    });
    expect(r.weightChange).toBeCloseTo(0.2);
  });
  it("minggu berjalan memakai berat terakhir sebelumnya sebagai awal, dan membandingkan repetisi", () => {
    const r = weeklyReport({ ...base, weekOf: addDays(MONDAY, 7) });
    expect(r).toMatchObject({
      running: true,
      weightStart: 60.2,
      weightEnd: 60.3,
      avgKcal: null,
      days: 3,
    });
    expect(r.reps).toEqual([{ slug: "squat", name: "squat", unit: "rep", before: 8, now: 10 }]);
    expect(r.recommendations.length).toBeGreaterThan(0);
  });
  it("tidak menyalahkan pengguna saat minggu kosong", () => {
    const r = weeklyReport({
      ...base,
      weights: [],
      sets: [],
      dayOf: (d) => day(d),
      ratioOf: () => 0,
      weekOf: MONDAY,
    });
    expect(r.weightChange).toBeNull();
    expect(r.highlights[0]).toContain("tidak apa-apa");
    expect(r.recommendations.length).toBeLessThanOrEqual(3);
  });
  it("mendaftar minggu dari yang terbaru", () => {
    expect(weeksSince("2026-01-07", "2026-01-20")).toEqual([
      "2026-01-19",
      "2026-01-12",
      "2026-01-05",
    ]);
  });
});

describe("pengingat", () => {
  const rows: ReminderRow[] = [
    { kind: "breakfast", enabled: true, times: ["07:00:00"], days: [1, 2, 3, 4, 5, 6, 7] },
    { kind: "water", enabled: true, times: ["07:00:00", "14:00:00"], days: [1] },
    { kind: "sleep", enabled: false, times: ["07:00:00"], days: [1] },
  ];
  const context = { day: emptyDay(MONDAY), waterTarget: 2000, weighedToday: false, restDay: false };
  it("muncul sekali, tepat waktu, dan hanya yang aktif", () => {
    const at = (minutes: number, fired: string[] = [], date = MONDAY) =>
      dueReminders(rows, date, minutes, context, fired).map((d) => d.kind);
    expect(at(419)).toEqual([]);
    expect(at(425)).toEqual(["breakfast", "water"]);
    expect(at(425, [`${MONDAY}|breakfast|07:00`])).toEqual(["water"]);
    expect(at(445)).toEqual([]);
    expect(at(425, [], addDays(MONDAY, 1))).toEqual(["breakfast"]);
  });
  it("berhenti di batas harian", () => {
    const fired = Array.from({ length: 8 }, (_, i) => `${MONDAY}|x|0${i}:00`);
    expect(dueReminders(rows, MONDAY, 425, context, fired)).toEqual([]);
  });
  it("melewati hal yang sudah dikerjakan", () => {
    expect(alreadyDone("water", { ...context, day: day(MONDAY, { water: 2000 }) })).toBe(true);
    expect(alreadyDone("weigh", { ...context, weighedToday: true })).toBe(true);
    expect(alreadyDone("workout", { ...context, restDay: true })).toBe(true);
    expect(alreadyDone("breakfast", context)).toBe(false);
  });
  it("membuat kalender yang valid dan hanya berisi jadwal aktif", () => {
    const ics = buildCalendar(rows, "2026-01-06", 30, new Date("2026-01-06T00:00:00Z"));
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain("DTSTART:20260112T140000"); // air hanya Senin, jadi mulai Senin berikutnya
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20260204T235959");
    expect(ics.split("\r\n").every((l) => l.length <= 75 || l.startsWith("RRULE"))).toBe(true);
  });
});

describe("grafik", () => {
  it("memakai garis bantu bulat yang mencakup semua nilai", () => {
    expect(niceTicks(60.3, 61.23)).toEqual([60, 60.5, 61, 61.5]);
    expect(niceTicks(0, 2300)).toEqual([0, 1000, 2000, 3000]);
    expect(niceTicks(0, 7)).toEqual([0, 2, 4, 6, 8]);
    expect(niceTicks(60, 60)).toEqual([60, 60.1]);
  });
});
