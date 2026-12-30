import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Navigate } from "react-router";
import { ErrorState, PageSkeleton } from "@/components/ui";
import {
  useDays,
  useProfile,
  useSchedule,
  useWeights,
  type ReadyProfile,
  type Weight,
} from "./api";
import { todayISO, type ISODate } from "./dates";
import { emptyDay, evaluateHabits, habitRatio, type DayData, type HabitState } from "./habits";
import { phaseOf, plannedDay, programDay, type PlannedDay, type ScheduleRow } from "./program";

export type Journey = {
  profile: ReadyProfile;
  schedule: ScheduleRow[];
  weights: Weight[];
  latestWeight: number;
  today: ISODate;
  /** Hari program; > 90 berarti program sudah selesai. */
  day: number;
  phase: ReturnType<typeof phaseOf>;
  dayOf: (date: ISODate) => DayData;
  planOf: (date: ISODate) => PlannedDay;
  habitsOf: (date: ISODate) => HabitState[];
  ratioOf: (date: ISODate) => number;
};

const JourneyContext = createContext<Journey | null>(null);

export function useJourney(): Journey {
  const value = useContext(JourneyContext);
  if (!value) throw new Error("useJourney harus dipakai di dalam JourneyProvider");
  return value;
}

/** Tanggal hari ini yang ikut berganti saat lewat tengah malam atau aplikasi dibuka lagi. */
export function useToday(): ISODate {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const check = () => setToday(todayISO());
    const timer = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return today;
}

export function JourneyProvider({ children }: { children: ReactNode }) {
  const today = useToday();
  const profile = useProfile();
  const schedule = useSchedule();
  const weights = useWeights();
  const days = useDays(profile.data?.start_date, today);

  const value = useMemo<Journey | null>(() => {
    if (!profile.data?.onboarded_at || !schedule.data || !weights.data || !days.data) return null;
    const p = profile.data as ReadyProfile;
    const rows = schedule.data;
    const dayOf = (date: ISODate) => days.data.get(date) ?? emptyDay(date);
    const planOf = (date: ISODate) => plannedDay(date, p.start_date, rows);
    const habitsOf = (date: ISODate) => evaluateHabits(dayOf(date), planOf(date), p);
    const day = programDay(p.start_date, today);
    return {
      profile: p,
      schedule: rows,
      weights: weights.data,
      latestWeight: weights.data.at(-1)?.weight_kg ?? p.start_weight_kg,
      today,
      day,
      phase: phaseOf(day),
      dayOf,
      planOf,
      habitsOf,
      ratioOf: (date) => habitRatio(habitsOf(date)),
    };
  }, [profile.data, schedule.data, weights.data, days.data, today]);

  if (profile.data && !profile.data.onboarded_at) return <Navigate to="/onboarding" replace />;
  if (value) return <JourneyContext value={value}>{children}</JourneyContext>;
  const failed = [profile, schedule, weights, days].find((q) => q.isError);
  if (failed)
    return (
      <ErrorState
        error={failed.error}
        onRetry={() =>
          [profile, schedule, weights, days].forEach((q) => q.isError && void q.refetch())
        }
      />
    );
  return <PageSkeleton />;
}
