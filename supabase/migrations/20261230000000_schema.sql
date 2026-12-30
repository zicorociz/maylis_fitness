-- MyBody Journey: skema inti.
-- Prinsip: setiap baris dimiliki satu pengguna, RLS aktif di semua tabel,
-- anon tidak punya akses, dan relasi antartabel selalu menyertakan user_id
-- supaya baris milik akun lain tidak bisa dirujuk.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ── Profil ────────────────────────────────────────────────────────────────
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  sex text not null default 'male' check (sex in ('male', 'female')),
  age smallint check (age between 13 and 100),
  height_cm numeric(4, 1) check (height_cm between 100 and 230),
  start_weight_kg numeric(4, 1) check (start_weight_kg between 25 and 250),
  start_date date not null default current_date,
  target_1_kg numeric(4, 1) check (target_1_kg between 25 and 250),
  target_2_kg numeric(4, 1) check (target_2_kg between 25 and 250),
  target_long_kg numeric(4, 1) check (target_long_kg between 25 and 250),
  kcal_min integer not null default 1900 check (kcal_min between 1000 and 6000),
  kcal_max integer not null default 2100 check (kcal_max between 1000 and 6000),
  protein_min integer not null default 65 check (protein_min between 20 and 300),
  protein_max integer not null default 75 check (protein_max between 20 and 300),
  water_target_ml integer not null default 2000 check (water_target_ml between 500 and 6000),
  food_budget_min integer not null default 20000 check (food_budget_min >= 0),
  food_budget_max integer not null default 30000 check (food_budget_max >= 0),
  sets_per_exercise smallint not null default 2 check (sets_per_exercise between 1 and 5),
  rest_seconds smallint not null default 75 check (rest_seconds between 30 and 180),
  -- Tanggal terakhir target kalori dinaikkan, supaya saran yang sama tidak muncul terus.
  kcal_adjusted_on date,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  constraint profiles_kcal_range check (kcal_max >= kcal_min),
  constraint profiles_protein_range check (protein_max >= protein_min),
  constraint profiles_budget_range check (food_budget_max >= food_budget_min),
  constraint profiles_targets_ascending check (target_1_kg <= target_2_kg and target_2_kg <= target_long_kg),
  constraint profiles_onboarding_complete check (
    onboarded_at is null
    or (age is not null and height_cm is not null and start_weight_kg is not null
        and target_1_kg is not null and target_2_kg is not null and target_long_kg is not null)
  )
);

-- ── Nutrisi ───────────────────────────────────────────────────────────────
-- Nilai nutrisi adalah estimasi per porsi dan sepenuhnya bisa diedit pengguna.
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  category text not null default 'lainnya' check (category in
    ('karbohidrat', 'protein_hewani', 'protein_nabati', 'sayur', 'buah', 'susu', 'masakan', 'camilan', 'minuman', 'lainnya')),
  serving_label text not null default '1 porsi' check (char_length(btrim(serving_label)) between 1 and 60),
  kcal numeric(6, 1) not null check (kcal between 0 and 5000),
  protein_g numeric(5, 1) not null check (protein_g between 0 and 500),
  price_idr integer check (price_idr between 0 and 10000000),
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index foods_user_name_serving on public.foods (user_id, lower(name), lower(serving_label));

-- Catatan makan menyimpan salinan nilai nutrisi, jadi mengubah atau menghapus
-- makanan di database tidak mengubah riwayat.
create table public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'snack', 'dinner')),
  food_id uuid,
  food_name text not null check (char_length(btrim(food_name)) between 1 and 80),
  serving_label text not null default '1 porsi' check (char_length(serving_label) between 1 and 60),
  quantity numeric(5, 2) not null default 1 check (quantity > 0 and quantity <= 50),
  kcal_per_serving numeric(6, 1) not null check (kcal_per_serving between 0 and 5000),
  protein_per_serving numeric(5, 1) not null check (protein_per_serving between 0 and 500),
  cost_idr integer check (cost_idr between 0 and 10000000),
  kcal numeric generated always as (round(quantity * kcal_per_serving, 1)) stored,
  protein_g numeric generated always as (round(quantity * protein_per_serving, 1)) stored,
  created_at timestamptz not null default now(),
  foreign key (food_id, user_id) references public.foods (id, user_id) on delete set null (food_id)
);
create index meal_logs_user_date on public.meal_logs (user_id, log_date);
create index meal_logs_food on public.meal_logs (food_id);

create table public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  amount_ml integer not null check (amount_ml between 10 and 3000),
  created_at timestamptz not null default now()
);
create index water_logs_user_date on public.water_logs (user_id, log_date);

-- ── Tubuh ─────────────────────────────────────────────────────────────────
create table public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  weight_kg numeric(5, 2) not null check (weight_kg between 25 and 250),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  arm_cm numeric(4, 1) check (arm_cm between 10 and 200),
  chest_cm numeric(4, 1) check (chest_cm between 30 and 250),
  waist_cm numeric(4, 1) check (waist_cm between 30 and 250),
  thigh_cm numeric(4, 1) check (thigh_cm between 15 and 200),
  calf_cm numeric(4, 1) check (calf_cm between 10 and 150),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  unique (user_id, log_date),
  constraint body_measurements_not_empty check (num_nonnulls(arm_cm, chest_cm, waist_cm, thigh_cm, calf_cm) > 0)
);

create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  pose text not null default 'front' check (pose in ('front', 'side', 'back')),
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  constraint progress_photos_own_folder check (storage_path like user_id::text || '/%')
);
create index progress_photos_user_date on public.progress_photos (user_id, log_date);

-- ── Latihan ───────────────────────────────────────────────────────────────
create table public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  code text not null check (code in ('A', 'B', 'WALK', 'MOBILITY')),
  name text not null check (char_length(name) between 1 and 60),
  kind text not null check (kind in ('strength', 'walk', 'mobility')),
  unique (user_id, code),
  unique (id, user_id)
);

create table public.workout_plan_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_id uuid not null,
  position smallint not null,
  slug text not null check (slug ~ '^[a-z0-9-]{1,40}$'),
  name text not null check (char_length(name) between 1 and 60),
  metric text not null check (metric in ('reps', 'seconds')),
  target_min smallint not null check (target_min between 1 and 600),
  target_max smallint not null check (target_max between 1 and 600),
  side_label text not null default '' check (char_length(side_label) <= 30),
  cue text not null default '' check (char_length(cue) <= 300),
  harder text not null default '' check (char_length(harder) <= 200),
  unique (plan_id, slug),
  constraint plan_exercises_range check (target_max >= target_min),
  foreign key (plan_id, user_id) references public.workout_plans (id, user_id) on delete cascade
);

-- weekday mengikuti ISO: 1 = Senin … 7 = Minggu. Hari 'strength' dirotasi A/B oleh aplikasi.
create table public.workout_schedule (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  slot text not null check (slot in ('strength', 'walk', 'mobility', 'rest')),
  duration_min smallint check (duration_min between 1 and 240),
  primary key (user_id, weekday)
);

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_date date not null,
  plan_code text not null check (plan_code in ('A', 'B', 'WALK', 'MOBILITY')),
  plan_name text not null check (char_length(plan_name) between 1 and 60),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'stopped')),
  -- 'stopped' berarti dihentikan karena tubuh tidak memungkinkan, bukan kegagalan.
  stop_reason text check (stop_reason in ('pain', 'unwell', 'tired', 'other')),
  difficulty smallint check (difficulty between 1 and 5),
  duration_min smallint check (duration_min between 1 and 600),
  note text not null default '' check (char_length(note) <= 1000),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (id, user_id),
  unique (user_id, session_date, plan_code)
);

create table public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null,
  exercise_slug text not null check (exercise_slug ~ '^[a-z0-9-]{1,40}$'),
  exercise_name text not null check (char_length(exercise_name) between 1 and 60),
  set_number smallint not null check (set_number between 1 and 10),
  metric text not null check (metric in ('reps', 'seconds')),
  value smallint not null check (value between 0 and 1000),
  difficulty text not null default 'ok' check (difficulty in ('easy', 'ok', 'hard')),
  created_at timestamptz not null default now(),
  unique (session_id, exercise_slug, set_number),
  foreign key (session_id, user_id) references public.workout_sessions (id, user_id) on delete cascade
);
create index exercise_logs_user on public.exercise_logs (user_id, exercise_slug);

-- ── Kebiasaan & pengingat ─────────────────────────────────────────────────
-- Hanya menyimpan centang manual. Tanpa baris, status dihitung otomatis dari
-- catatan makan, air, dan latihan.
create table public.habit_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  habit text not null check (habit in
    ('breakfast', 'lunch', 'snack', 'dinner', 'protein', 'water', 'workout', 'sleep', 'screen')),
  done boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, log_date, habit)
);

create table public.reminders (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in
    ('breakfast', 'lunch', 'snack', 'dinner', 'water', 'workout', 'weigh', 'sleep')),
  enabled boolean not null default false,
  times time[] not null check (cardinality(times) between 1 and 4),
  days smallint[] not null default '{1,2,3,4,5,6,7}' check (
    cardinality(days) between 1 and 7 and days <@ '{1,2,3,4,5,6,7}'::smallint[]),
  primary key (user_id, kind)
);

-- ── Ringkasan harian ──────────────────────────────────────────────────────
-- security_invoker memastikan RLS tabel dasar tetap berlaku.
create view public.daily_nutrition with (security_invoker = true) as
select
  user_id,
  log_date,
  sum(kcal) as kcal,
  sum(protein_g) as protein_g,
  coalesce(sum(cost_idr), 0)::integer as cost_idr,
  bool_or(meal_type = 'breakfast') as breakfast,
  bool_or(meal_type = 'lunch') as lunch,
  bool_or(meal_type = 'snack') as snack,
  bool_or(meal_type = 'dinner') as dinner
from public.meal_logs
group by user_id, log_date;

create view public.daily_water with (security_invoker = true) as
select user_id, log_date, sum(amount_ml)::integer as amount_ml
from public.water_logs
group by user_id, log_date;

-- ── Keamanan: RLS + grant ─────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'foods', 'meal_logs', 'water_logs', 'weight_logs', 'body_measurements', 'progress_photos',
    'workout_plans', 'workout_plan_exercises', 'workout_schedule', 'workout_sessions',
    'exercise_logs', 'habit_logs', 'reminders'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy "pemilik saja" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end
$$;

-- Profil dibuat oleh trigger dan dihapus bersama akun, jadi klien hanya boleh membaca dan mengubah.
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select, update on public.profiles to authenticated;
create policy "baca profil sendiri" on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "ubah profil sendiri" on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.daily_nutrition, public.daily_water from public, anon, authenticated;
grant select on public.daily_nutrition, public.daily_water to authenticated;
