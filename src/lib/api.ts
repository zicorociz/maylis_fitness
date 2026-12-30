import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { toast } from "sonner";
import type { Database } from "./database.types";
import type { ISODate } from "./dates";
import { friendlyError } from "./errors";
import { emptyDay, type DayData, type HabitKey, type MealType, type SessionLite } from "./habits";
import type { PlanCode, ScheduleRow } from "./program";
import type { ReminderRow } from "./reminders";
import { supabase } from "./supabase";
import type { SetLog } from "./workout";

type Tables = Database["public"]["Tables"];
type Row<T extends keyof Tables> = Tables[T]["Row"];
export type Insert<T extends keyof Tables> = Tables[T]["Insert"];
export type Update<T extends keyof Tables> = Tables[T]["Update"];

export type Profile = Row<"profiles">;
export type ReadyProfile = Profile & {
  [
    K in "age" | "height_cm" | "start_weight_kg" | "target_1_kg" | "target_2_kg" | "target_long_kg"
  ]: number;
};
export type Food = Row<"foods">;
export type Meal = Omit<Row<"meal_logs">, "meal_type" | "kcal" | "protein_g"> & {
  meal_type: MealType;
  kcal: number;
  protein_g: number;
};
export type Water = Row<"water_logs">;
export type Weight = Row<"weight_logs">;
export type Measurement = Row<"body_measurements">;
export type Photo = Row<"progress_photos">;
export type PlanExercise = Omit<Row<"workout_plan_exercises">, "metric"> & {
  metric: "reps" | "seconds";
};
export type Plan = Omit<Row<"workout_plans">, "code"> & {
  code: PlanCode;
  exercises: PlanExercise[];
};
export type Session = Omit<Row<"workout_sessions">, "status" | "plan_code"> & {
  status: SessionLite["status"];
  plan_code: PlanCode;
};

const PAGE = 1000;

/** PostgREST membatasi 1.000 baris per permintaan; ambil semua halaman supaya data lama tidak hilang diam-diam. */
async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

/** Lempar error Supabase supaya React Query menanganinya. */
export async function must<T>(request: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

// ── Baca ──────────────────────────────────────────────────────────────────

export const useProfile = () =>
  useQuery({
    queryKey: ["profile"],
    queryFn: () => must(supabase.from("profiles").select("*").single()) as Promise<Profile>,
  });

export const useSchedule = () =>
  useQuery({
    queryKey: ["schedule"],
    queryFn: () =>
      must(
        supabase.from("workout_schedule").select("weekday, slot, duration_min").order("weekday"),
      ) as Promise<ScheduleRow[]>,
  });

export const useWeights = () =>
  useQuery({
    queryKey: ["weights"],
    queryFn: () =>
      fetchAll<Weight>((a, b) =>
        supabase.from("weight_logs").select("*").order("log_date").range(a, b),
      ),
  });

export function useDays(from: ISODate | undefined, to: ISODate) {
  return useQuery({
    queryKey: ["days", from, to],
    enabled: Boolean(from),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const start = from!;
      const [nutrition, water, habits, sessions] = await Promise.all([
        fetchAll<
          Record<MealType, boolean> & {
            log_date: string;
            kcal: number;
            protein_g: number;
            cost_idr: number;
          }
        >((a, b) =>
          supabase
            .from("daily_nutrition")
            .select("*")
            .gte("log_date", start)
            .lte("log_date", to)
            .order("log_date")
            .range(a, b),
        ),
        fetchAll<{ log_date: string; amount_ml: number }>((a, b) =>
          supabase
            .from("daily_water")
            .select("*")
            .gte("log_date", start)
            .lte("log_date", to)
            .order("log_date")
            .range(a, b),
        ),
        fetchAll<{ log_date: string; habit: HabitKey; done: boolean }>((a, b) =>
          supabase
            .from("habit_logs")
            .select("log_date, habit, done")
            .gte("log_date", start)
            .lte("log_date", to)
            .order("log_date")
            .order("habit")
            .range(a, b),
        ),
        fetchAll<SessionLite & { session_date: string }>((a, b) =>
          supabase
            .from("workout_sessions")
            .select("id, session_date, plan_code, plan_name, status")
            .gte("session_date", start)
            .lte("session_date", to)
            .order("session_date")
            .order("id")
            .range(a, b),
        ),
      ]);
      const map = new Map<ISODate, DayData>();
      const day = (date: ISODate) => {
        const d = map.get(date) ?? emptyDay(date);
        map.set(date, d);
        return d;
      };
      for (const n of nutrition)
        Object.assign(day(n.log_date), {
          kcal: Number(n.kcal),
          protein: Number(n.protein_g),
          cost: n.cost_idr,
          meals: { breakfast: n.breakfast, lunch: n.lunch, snack: n.snack, dinner: n.dinner },
        });
      for (const w of water) day(w.log_date).water = w.amount_ml;
      for (const h of habits) day(h.log_date).overrides[h.habit] = h.done;
      for (const s of sessions) day(s.session_date).sessions.push(s);
      return map;
    },
  });
}

export const useMeals = (date: ISODate) =>
  useQuery({
    queryKey: ["meals", date],
    queryFn: () =>
      must(
        supabase.from("meal_logs").select("*").eq("log_date", date).order("created_at"),
      ) as Promise<Meal[]>,
  });

export const useRecentMeals = () =>
  useQuery({
    queryKey: ["meals", "recent"],
    queryFn: () =>
      must(
        supabase.from("meal_logs").select("*").order("created_at", { ascending: false }).limit(150),
      ) as Promise<Meal[]>,
  });

export const useWater = (date: ISODate) =>
  useQuery({
    queryKey: ["water", date],
    queryFn: () =>
      must(
        supabase.from("water_logs").select("*").eq("log_date", date).order("created_at"),
      ) as Promise<Water[]>,
  });

export const useFoods = () =>
  useQuery({
    queryKey: ["foods"],
    queryFn: () =>
      fetchAll<Food>((a, b) =>
        supabase.from("foods").select("*").order("name").order("id").range(a, b),
      ),
  });

export const useMeasurements = () =>
  useQuery({
    queryKey: ["measurements"],
    queryFn: () =>
      fetchAll<Measurement>((a, b) =>
        supabase.from("body_measurements").select("*").order("log_date").range(a, b),
      ),
  });

export const usePhotos = () =>
  useQuery({
    queryKey: ["photos"],
    queryFn: () =>
      fetchAll<Photo>((a, b) =>
        supabase
          .from("progress_photos")
          .select("*")
          .order("log_date")
          .order("created_at")
          .range(a, b),
      ),
  });

export const PHOTO_BUCKET = "progress-photos";

/** Foto diunduh dengan sesi pengguna, bukan lewat URL yang bisa dibagikan. */
export const usePhotoBlob = (path: string) =>
  useQuery({
    queryKey: ["photo-blob", path],
    staleTime: Infinity,
    gcTime: 5 * 60_000,
    queryFn: async () => (await must(supabase.storage.from(PHOTO_BUCKET).download(path)))!,
  });

export const usePlans = () =>
  useQuery({
    queryKey: ["plans"],
    queryFn: async () => {
      const [plans, exercises] = await Promise.all([
        must(supabase.from("workout_plans").select("*").order("code")),
        must(supabase.from("workout_plan_exercises").select("*").order("position")),
      ]);
      return (plans ?? []).map((p) => ({
        ...p,
        exercises: (exercises ?? []).filter((e) => e.plan_id === p.id),
      })) as Plan[];
    },
  });

export const useSessions = () =>
  useQuery({
    queryKey: ["sessions"],
    queryFn: () =>
      fetchAll<Session>((a, b) =>
        supabase
          .from("workout_sessions")
          .select("*")
          .order("session_date", { ascending: false })
          .order("id")
          .range(a, b),
      ),
  });

/** Semua set yang pernah dicatat, lengkap dengan tanggal sesinya. */
export const useSets = () =>
  useQuery({
    queryKey: ["sets"],
    queryFn: async () => {
      const rows = await fetchAll<
        Omit<SetLog, "session_date"> & { workout_sessions: { session_date: string } }
      >((a, b) =>
        supabase
          .from("exercise_logs")
          .select(
            "session_id, exercise_slug, exercise_name, metric, set_number, value, difficulty, workout_sessions!inner(session_date)",
          )
          .order("id")
          .range(a, b),
      );
      return rows.map(({ workout_sessions, ...r }) => ({
        ...r,
        session_date: workout_sessions.session_date,
      }));
    },
  });

export const useReminders = () =>
  useQuery({
    queryKey: ["reminders"],
    queryFn: () =>
      must(supabase.from("reminders").select("kind, enabled, times, days")) as Promise<
        ReminderRow[]
      >,
  });

// ── Tulis ─────────────────────────────────────────────────────────────────

type Touches =
  | "profile"
  | "schedule"
  | "weights"
  | "days"
  | "meals"
  | "water"
  | "foods"
  | "measurements"
  | "photos"
  | "plans"
  | "sessions"
  | "sets"
  | "reminders";

/**
 * Mutasi standar: setelah tersimpan, kueri terkait dimuat ulang sehingga dashboard selalu
 * mengikuti database. `inline` dipakai form di dalam sheet yang menampilkan error-nya sendiri.
 */
export function useWrite<V = void, R = unknown>(
  fn: (vars: V) => Promise<R>,
  options: {
    touches: Touches[];
    success?: string;
    inline?: boolean;
    onSuccess?: (result: R, vars: V) => void;
  },
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (result, vars) => {
      await Promise.all(
        options.touches.map((k) => client.invalidateQueries({ queryKey: [k] as QueryKey })),
      );
      if (options.success) toast.success(options.success);
      options.onSuccess?.(result, vars);
    },
    onError: (error) => {
      if (!options.inline) toast.error(friendlyError(error));
    },
  });
}

export const useUpdateProfile = (success = "Tersimpan", onSuccess?: () => void) =>
  useWrite(
    async (patch: Update<"profiles">) => {
      const { data } = await supabase.auth.getSession();
      await must(
        supabase
          .from("profiles")
          .update(patch)
          .eq("user_id", data.session!.user.id)
          .select()
          .single(),
      );
    },
    { touches: ["profile"], success, inline: true, onSuccess },
  );

export const useToggleHabit = () =>
  useWrite(
    async (v: { date: ISODate; habit: HabitKey; done: boolean; auto: boolean }) => {
      // Kembali ke status otomatis bila sama, supaya catatan berikutnya tetap terdeteksi.
      if (v.done === v.auto)
        await must(
          supabase.from("habit_logs").delete().eq("log_date", v.date).eq("habit", v.habit),
        );
      else
        await must(
          supabase.from("habit_logs").upsert({ log_date: v.date, habit: v.habit, done: v.done }),
        );
    },
    { touches: ["days"] },
  );

export const useAddWater = () =>
  useWrite(
    async (v: { date: ISODate; amount: number }) =>
      must(supabase.from("water_logs").insert({ log_date: v.date, amount_ml: v.amount })),
    { touches: ["water", "days"] },
  );
