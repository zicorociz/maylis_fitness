import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { addUser, as, createDb } from "./setup";

let db: PGlite;
let me: string;
let other: string;

const TABLES = [
  "profiles",
  "foods",
  "meal_logs",
  "water_logs",
  "weight_logs",
  "body_measurements",
  "progress_photos",
  "workout_plans",
  "workout_plan_exercises",
  "workout_schedule",
  "workout_sessions",
  "exercise_logs",
  "habit_logs",
  "reminders",
];

const session = (user: string, code = "A", date = "2026-01-05") =>
  as<{ id: string }>(
    db,
    user,
    "insert into workout_sessions (session_date, plan_code, plan_name) values ($1, $2, 'Workout') returning id",
    [date, code],
  ).then((r) => r[0].id);

beforeAll(async () => {
  db = await createDb();
  me = await addUser(db, "pemilik@example.com");
  await expect(addUser(db, "kedua@example.com")).rejects.toThrow("single_account_only");
  // Akun kedua hanya dibuat untuk membuktikan isolasi RLS bila aturan akun tunggal suatu saat dilonggarkan.
  await db.exec("alter table auth.users disable trigger mybody_single_account");
  other = await addUser(db, "kedua@example.com");
});

describe("akun dan data awal", () => {
  it("pendaftaran tertutup setelah ada akun", async () => {
    expect(await as(db, null, "select public.signup_open() as open")).toEqual([{ open: false }]);
  });

  it("menyiapkan makanan, latihan, jadwal, dan pengingat", async () => {
    const foods = await as<{ name: string }>(db, me, "select name from foods");
    expect(foods.length).toBeGreaterThan(50);
    const plans = await as<{ code: string; n: number }>(
      db,
      me,
      "select p.code, count(e.id)::int n from workout_plans p left join workout_plan_exercises e on e.plan_id = p.id group by 1 order by 1",
    );
    expect(plans).toEqual([
      { code: "A", n: 5 },
      { code: "B", n: 5 },
      { code: "MOBILITY", n: 5 },
      { code: "WALK", n: 0 },
    ]);
    expect(await as(db, me, "select slot from workout_schedule order by weekday")).toEqual(
      ["strength", "walk", "strength", "mobility", "strength", "walk", "rest"].map((slot) => ({
        slot,
      })),
    );
    expect(await as(db, me, "select kind from reminders")).toHaveLength(8);
  });

  it("onboarding menyimpan profil dan berat awal sekaligus", async () => {
    await as(
      db,
      me,
      "select complete_onboarding('Uji', 'male', 30, 170, 60, '2026-01-05', 62, 64, 67)",
    );
    expect(
      await as(db, me, "select weight_kg::float w, log_date::text d from weight_logs"),
    ).toEqual([{ w: 60, d: "2026-01-05" }]);
    // Target tidak berurutan ditolak, dan tidak ada yang berubah setengah jalan.
    await expect(
      as(
        db,
        me,
        "select complete_onboarding('Uji', 'male', 30, 170, 61, '2026-01-06', 70, 64, 67)",
      ),
    ).rejects.toThrow("profiles_targets_ascending");
    expect(await as(db, me, "select 1 from weight_logs")).toHaveLength(1);
  });

  it("profil tidak bisa dibuat atau dihapus dari klien", async () => {
    await expect(as(db, me, "delete from profiles")).rejects.toThrow("permission denied");
    await expect(
      as(db, me, "insert into profiles (user_id) values (gen_random_uuid())"),
    ).rejects.toThrow("permission denied");
  });
});

describe("keamanan", () => {
  it("semua tabel publik memakai RLS dan tidak ada yang luput dari daftar uji", async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
      "select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'",
    );
    expect(rows.map((r) => r.relname).sort()).toEqual([...TABLES].sort());
    expect(rows.every((r) => r.relrowsecurity)).toBe(true);
  });

  it.each([...TABLES, "daily_nutrition", "daily_water"])(
    "anon tidak bisa membaca %s",
    async (table) => {
      await expect(as(db, null, `select * from ${table}`)).rejects.toThrow("permission denied");
    },
  );

  it("anon tidak bisa menjalankan onboarding atau fungsi privat", async () => {
    await expect(
      as(
        db,
        null,
        "select complete_onboarding('x', 'male', 30, 170, 60, '2026-01-05', 62, 64, 67)",
      ),
    ).rejects.toThrow("permission denied");
    await expect(as(db, me, "select private.provision_user(gen_random_uuid())")).rejects.toThrow(
      "permission denied",
    );
  });

  it("pengguna lain tidak melihat, mengubah, atau menghapus data saya", async () => {
    const id = await session(me);
    await as(
      db,
      me,
      "insert into exercise_logs (session_id, exercise_slug, exercise_name, set_number, metric, value) values ($1,'squat','Squat',1,'reps',10)",
      [id],
    );
    await as(db, me, "insert into water_logs (log_date, amount_ml) values ('2026-01-05', 250)");
    await as(
      db,
      me,
      "insert into meal_logs (log_date, meal_type, food_name, kcal_per_serving, protein_per_serving) values ('2026-01-05','lunch','Nasi',200,4)",
    );
    await as(db, me, "insert into body_measurements (log_date, arm_cm) values ('2026-01-05', 25)");
    await as(
      db,
      me,
      "insert into habit_logs (log_date, habit, done) values ('2026-01-05','sleep',true)",
    );
    await as(
      db,
      me,
      "insert into progress_photos (log_date, storage_path) values ('2026-01-05', $1)",
      [`${me}/a.jpg`],
    );
    for (const table of [...TABLES, "daily_nutrition", "daily_water"]) {
      expect(await as(db, me, `select user_id from ${table}`), table).not.toHaveLength(0);
      expect(
        await as(db, other, `select 1 from ${table} where user_id = $1`, [me]),
        table,
      ).toHaveLength(0);
    }
    for (const table of TABLES.filter((t) => t !== "profiles"))
      expect(
        await as(db, other, `delete from ${table} where user_id = $1 returning 1`, [me]),
        table,
      ).toHaveLength(0);
    expect(
      await as(db, other, "update profiles set display_name = 'x' where user_id = $1 returning 1", [
        me,
      ]),
    ).toHaveLength(0);
  });

  it("tidak bisa menulis atas nama atau ke relasi milik pengguna lain", async () => {
    await expect(
      as(
        db,
        other,
        "insert into water_logs (user_id, log_date, amount_ml) values ($1, '2026-01-05', 250)",
        [me],
      ),
    ).rejects.toThrow("row-level security");
    const mine = await session(me, "B", "2026-01-07");
    await expect(
      as(
        db,
        other,
        "insert into exercise_logs (session_id, exercise_slug, exercise_name, set_number, metric, value) values ($1,'squat','Squat',1,'reps',10)",
        [mine],
      ),
    ).rejects.toThrow("foreign key");
  });

  it("bucket foto privat dan dibatasi per folder pengguna", async () => {
    const { rows } = await db.query(
      "select public from storage.buckets where id = 'progress-photos'",
    );
    expect(rows).toEqual([{ public: false }]);
    const put = (user: string | null, path: string) =>
      as(db, user, "insert into storage.objects (bucket_id, name) values ('progress-photos', $1)", [
        path,
      ]);
    await put(me, `${me}/a.jpg`);
    await expect(put(other, `${me}/b.jpg`)).rejects.toThrow("row-level security");
    await expect(put(null, `${me}/c.jpg`)).rejects.toThrow("row-level security");
    expect(await as(db, me, "select 1 from storage.objects")).toHaveLength(1);
    expect(await as(db, other, "select 1 from storage.objects")).toHaveLength(0);
    expect(await as(db, null, "select 1 from storage.objects")).toHaveLength(0);
    await expect(
      as(db, me, "insert into progress_photos (log_date, storage_path) values ('2026-01-05', $1)", [
        `${other}/x.jpg`,
      ]),
    ).rejects.toThrow("progress_photos_own_folder");
  });
});

describe("integritas data", () => {
  it("menghitung nutrisi per porsi dan menjumlahkannya per hari", async () => {
    const add = (type: string, q: number, kcal: number, protein: number) =>
      as(
        db,
        me,
        "insert into meal_logs (log_date, meal_type, food_name, quantity, kcal_per_serving, protein_per_serving, cost_idr) values ('2026-02-01',$1,'Uji',$2,$3,$4,5000)",
        [type, q, kcal, protein],
      );
    await add("breakfast", 1.5, 195, 4);
    await add("dinner", 2, 80, 6.5);
    const [day] = await as(
      db,
      me,
      "select kcal::float, protein_g::float, cost_idr, breakfast, lunch from daily_nutrition where log_date = '2026-02-01'",
    );
    expect(day).toEqual({
      kcal: 452.5,
      protein_g: 19,
      cost_idr: 10000,
      breakfast: true,
      lunch: false,
    });
  });

  it("riwayat makan tetap utuh saat makanan diubah atau dihapus", async () => {
    const [food] = await as<{ id: string }>(db, me, "select id from foods where name = 'Pisang'");
    await as(
      db,
      me,
      "insert into meal_logs (log_date, meal_type, food_id, food_name, kcal_per_serving, protein_per_serving) values ('2026-02-02','snack',$1,'Pisang',95,1)",
      [food.id],
    );
    await as(db, me, "update foods set kcal = 500 where id = $1", [food.id]);
    await as(db, me, "delete from foods where id = $1", [food.id]);
    expect(
      await as(
        db,
        me,
        "select food_id, food_name, kcal::float from meal_logs where log_date = '2026-02-02'",
      ),
    ).toEqual([{ food_id: null, food_name: "Pisang", kcal: 95 }]);
  });

  it("menghapus sesi ikut menghapus set di dalamnya", async () => {
    const id = await session(me, "A", "2026-02-03");
    await as(
      db,
      me,
      "insert into exercise_logs (session_id, exercise_slug, exercise_name, set_number, metric, value) values ($1,'squat','Squat',1,'reps',10)",
      [id],
    );
    await as(db, me, "delete from workout_sessions where id = $1", [id]);
    expect(
      await as(db, me, "select 1 from exercise_logs where session_id = $1", [id]),
    ).toHaveLength(0);
  });

  it.each([
    [
      "berat di luar batas",
      "insert into weight_logs (log_date, weight_kg) values ('2026-02-04', 5)",
    ],
    [
      "porsi nol",
      "insert into meal_logs (log_date, meal_type, food_name, quantity, kcal_per_serving, protein_per_serving) values ('2026-02-04','lunch','x',0,1,1)",
    ],
    [
      "waktu makan tidak dikenal",
      "insert into meal_logs (log_date, meal_type, food_name, kcal_per_serving, protein_per_serving) values ('2026-02-04','brunch','x',1,1)",
    ],
    ["ukuran kosong", "insert into body_measurements (log_date) values ('2026-02-04')"],
    ["rentang kalori terbalik", "update profiles set kcal_min = 3000"],
    ["pengingat tanpa hari", "update reminders set days = '{}'"],
  ])("menolak %s", async (_, sql) => {
    await expect(as(db, me, sql)).rejects.toThrow("check constraint");
  });

  it("satu berat badan per tanggal", async () => {
    await as(db, me, "insert into weight_logs (log_date, weight_kg) values ('2026-02-05', 60)");
    await expect(
      as(db, me, "insert into weight_logs (log_date, weight_kg) values ('2026-02-05', 61)"),
    ).rejects.toThrow("duplicate key");
  });
});
