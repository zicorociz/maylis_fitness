import { must } from "./api";
import { supabase } from "./supabase";

const TABLES = [
  "profiles",
  "weight_logs",
  "body_measurements",
  "meal_logs",
  "water_logs",
  "foods",
  "workout_plans",
  "workout_plan_exercises",
  "workout_schedule",
  "workout_sessions",
  "exercise_logs",
  "habit_logs",
  "reminders",
  "progress_photos",
] as const;

const PAGE = 1000;

/** Cadangan semua catatan dalam satu berkas JSON. Berkas foto tidak ikut, hanya daftarnya. */
export async function exportAll(): Promise<Blob> {
  const out: Record<string, unknown> = {
    app: "MyBody Journey",
    exported_at: new Date().toISOString(),
  };
  for (const table of TABLES) {
    const rows: unknown[] = [];
    const order =
      table === "profiles"
        ? ["user_id"]
        : table === "workout_schedule"
          ? ["weekday"]
          : table === "habit_logs"
            ? ["log_date", "habit"]
            : table === "reminders"
              ? ["kind"]
              : ["id"];
    for (let from = 0; ; from += PAGE) {
      let query = supabase.from(table).select("*");
      for (const column of order) query = query.order(column as never);
      const page = (await must(query.range(from, from + PAGE - 1))) as unknown[];
      rows.push(...page);
      if (page.length < PAGE) break;
    }
    out[table] = rows;
  }
  return new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
}
