-- Akun tunggal, data awal, dan onboarding.

create function private.seed_foods(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.foods (user_id, name, category, serving_label, kcal, protein_g)
  select p_user, f.name, f.category, f.serving, f.kcal, f.protein
  from (values
    ('Nasi putih', 'karbohidrat', '1 piring kecil (150 g)', 195, 4),
    ('Nasi merah', 'karbohidrat', '1 piring kecil (150 g)', 170, 4),
    ('Nasi uduk', 'karbohidrat', '1 piring (200 g)', 330, 6),
    ('Roti tawar', 'karbohidrat', '2 lembar (60 g)', 160, 5),
    ('Oatmeal', 'karbohidrat', '4 sdm kering (40 g)', 150, 5),
    ('Kentang rebus', 'karbohidrat', '1 buah sedang (150 g)', 130, 3),
    ('Ubi rebus', 'karbohidrat', '1 potong (100 g)', 90, 1.5),
    ('Singkong rebus', 'karbohidrat', '1 potong (100 g)', 155, 1),
    ('Telur ayam rebus', 'protein_hewani', '1 butir', 80, 6.5),
    ('Telur ceplok', 'protein_hewani', '1 butir', 95, 6.5),
    ('Telur dadar', 'protein_hewani', '1 butir', 110, 7),
    ('Dada ayam (matang, tanpa kulit)', 'protein_hewani', '100 g', 165, 31),
    ('Ayam goreng paha', 'protein_hewani', '1 potong (80 g)', 220, 19),
    ('Ayam bakar', 'protein_hewani', '1 potong (100 g)', 190, 25),
    ('Daging sapi tanpa lemak (matang)', 'protein_hewani', '100 g', 215, 27),
    ('Rendang sapi', 'protein_hewani', '1 potong (60 g)', 130, 13),
    ('Ikan lele goreng', 'protein_hewani', '1 ekor (80 g)', 190, 15),
    ('Ikan kembung', 'protein_hewani', '1 ekor (100 g)', 170, 22),
    ('Ikan tongkol', 'protein_hewani', '1 potong (100 g)', 130, 25),
    ('Sarden kaleng', 'protein_hewani', '1/2 kaleng kecil (80 g)', 145, 16),
    ('Tempe goreng', 'protein_nabati', '1 potong (50 g)', 170, 10),
    ('Tempe kukus / rebus', 'protein_nabati', '1 potong (50 g)', 95, 9.5),
    ('Tempe orek', 'protein_nabati', '1 porsi (50 g)', 130, 8),
    ('Tahu rebus / kukus', 'protein_nabati', '1 potong besar (100 g)', 80, 8),
    ('Tahu goreng', 'protein_nabati', '1 potong (50 g)', 75, 5),
    ('Kacang tanah sangrai', 'protein_nabati', '1 genggam (30 g)', 170, 7.5),
    ('Selai kacang', 'protein_nabati', '1 sdm (16 g)', 95, 4),
    ('Bayam bening', 'sayur', '1 mangkuk', 30, 2),
    ('Tumis kangkung', 'sayur', '1 porsi (100 g)', 90, 3),
    ('Sayur sop', 'sayur', '1 mangkuk', 60, 2),
    ('Sayur asem', 'sayur', '1 mangkuk', 80, 3),
    ('Sayur lodeh', 'sayur', '1 mangkuk', 150, 4),
    ('Capcay', 'sayur', '1 porsi', 120, 5),
    ('Pisang', 'buah', '1 buah (100 g)', 95, 1),
    ('Pepaya', 'buah', '1 potong (150 g)', 65, 0.7),
    ('Jeruk', 'buah', '1 buah', 60, 1),
    ('Mangga', 'buah', '1 buah kecil (150 g)', 90, 1.2),
    ('Alpukat', 'buah', '1/2 buah (100 g)', 160, 2),
    ('Susu UHT full cream', 'susu', '1 gelas (250 ml)', 150, 8),
    ('Susu bubuk full cream', 'susu', '1 gelas (27 g bubuk)', 135, 6.5),
    ('Yogurt', 'susu', '1 cup (150 g)', 110, 5),
    ('Keju lembaran', 'susu', '1 lembar', 60, 3),
    ('Nasi goreng telur', 'masakan', '1 piring (250 g)', 450, 13),
    ('Gado-gado', 'masakan', '1 porsi', 320, 14),
    ('Pecel sayur', 'masakan', '1 porsi', 260, 10),
    ('Soto ayam (tanpa nasi)', 'masakan', '1 mangkuk', 240, 18),
    ('Mie bakso sapi', 'masakan', '1 mangkuk', 350, 18),
    ('Bubur ayam', 'masakan', '1 mangkuk', 350, 15),
    ('Sate ayam + bumbu kacang', 'masakan', '5 tusuk', 200, 15),
    ('Mie instan goreng', 'masakan', '1 bungkus', 380, 8),
    ('Mie instan kuah', 'masakan', '1 bungkus', 330, 8),
    ('Perkedel kentang', 'camilan', '1 buah', 100, 3),
    ('Bakwan sayur', 'camilan', '1 buah', 130, 2),
    ('Bubur kacang hijau', 'camilan', '1 mangkuk', 220, 8),
    ('Kerupuk', 'camilan', '1 buah', 45, 0.5),
    ('Teh manis', 'minuman', '1 gelas', 80, 0),
    ('Kopi susu', 'minuman', '1 gelas', 120, 3),
    ('Susu cokelat bubuk', 'minuman', '1 sachet', 130, 3),
    ('Madu', 'lainnya', '1 sdm', 60, 0)
  ) as f (name, category, serving, kcal, protein)
  on conflict do nothing;
$$;

create function private.seed_workouts(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.workout_plans (user_id, code, name, kind) values
    (p_user, 'A', 'Workout A', 'strength'),
    (p_user, 'B', 'Workout B', 'strength'),
    (p_user, 'WALK', 'Jalan kaki', 'walk'),
    (p_user, 'MOBILITY', 'Mobility', 'mobility')
  on conflict do nothing;

  insert into public.workout_plan_exercises
    (user_id, plan_id, position, slug, name, metric, target_min, target_max, side_label, cue, harder)
  select p_user, p.id, e.position, e.slug, e.name, e.metric, e.tmin, e.tmax, e.side, e.cue, e.harder
  from (values
    ('A', 1, 'squat', 'Bodyweight Squat', 'reps', 8, 12, '',
      'Kaki selebar bahu, dorong pinggul ke belakang, dada tegak, lutut searah jari kaki.', 'Turun 3 detik, tahan 1 detik di bawah.'),
    ('A', 2, 'push-up', 'Wall/Incline Push-up', 'reps', 6, 10, '',
      'Badan lurus dari kepala ke tumit, siku sekitar 45° dari badan.', 'Pindah ke tumpuan yang lebih rendah: dinding, meja, lalu kursi kokoh.'),
    ('A', 3, 'glute-bridge', 'Glute Bridge', 'reps', 12, 15, '',
      'Tekan tumit ke lantai, angkat pinggul, kencangkan bokong 1 detik di atas.', 'Lakukan dengan satu kaki bergantian.'),
    ('A', 4, 'calf-raise', 'Calf Raises', 'reps', 15, 15, '',
      'Naik setinggi mungkin, turun perlahan. Pegang dinding untuk keseimbangan.', 'Berdiri di tepi anak tangga atau satu kaki bergantian.'),
    ('A', 5, 'dead-bug', 'Dead Bug', 'reps', 8, 8, 'per sisi',
      'Punggung bawah tetap menempel di lantai. Gerakkan tangan dan kaki berlawanan perlahan.', 'Tahan 2 detik saat tangan dan kaki terjulur.'),
    ('B', 1, 'reverse-lunge', 'Reverse Lunge', 'reps', 8, 8, 'per kaki',
      'Langkah ke belakang, kedua lutut menekuk, badan tegak. Pegang dinding bila goyah.', 'Turun 3 detik di setiap repetisi.'),
    ('B', 2, 'prone-ytw', 'Prone Y-T-W', 'reps', 8, 8, 'setiap posisi',
      'Tengkurap, angkat lengan membentuk Y, T, lalu W. Rapatkan tulang belikat, leher rileks.', 'Tahan 2 detik di puncak setiap posisi.'),
    ('B', 3, 'bird-dog', 'Bird Dog', 'reps', 8, 8, 'per sisi',
      'Julurkan tangan dan kaki berlawanan, pinggul tetap sejajar lantai.', 'Tahan 3 detik saat terjulur penuh.'),
    ('B', 4, 'side-plank', 'Side Plank', 'seconds', 15, 20, 'per sisi',
      'Siku di bawah bahu, badan lurus. Boleh bertumpu pada lutut.', 'Luruskan kaki, lalu angkat kaki atas.'),
    ('B', 5, 'wall-angel', 'Wall Angels', 'reps', 10, 10, '',
      'Punggung menempel dinding, gerakkan lengan naik turun seperti sayap.', 'Perlambat gerakan, pergelangan tangan tetap menempel dinding.'),
    ('MOBILITY', 1, 'cat-cow', 'Cat-Cow', 'seconds', 60, 60, '',
      'Lengkungkan dan bulatkan punggung mengikuti napas.', ''),
    ('MOBILITY', 2, 'thoracic-rotation', 'Rotasi Punggung Atas', 'seconds', 60, 60, 'per sisi',
      'Posisi merangkak, satu tangan di belakang kepala, putar siku ke atas.', ''),
    ('MOBILITY', 3, 'hip-flexor', 'Peregangan Hip Flexor', 'seconds', 60, 60, 'per sisi',
      'Setengah berlutut, dorong pinggul perlahan ke depan.', ''),
    ('MOBILITY', 4, 'hamstring', 'Peregangan Hamstring', 'seconds', 60, 60, 'per sisi',
      'Kaki lurus, condongkan badan dari pinggul, bukan dari punggung.', ''),
    ('MOBILITY', 5, 'chest-opener', 'Peregangan Dada', 'seconds', 60, 60, 'per sisi',
      'Lengan di kusen pintu, putar badan menjauh perlahan.', '')
  ) as e (code, position, slug, name, metric, tmin, tmax, side, cue, harder)
  join public.workout_plans p on p.user_id = p_user and p.code = e.code
  on conflict do nothing;

  insert into public.workout_schedule (user_id, weekday, slot, duration_min) values
    (p_user, 1, 'strength', null),
    (p_user, 2, 'walk', 20),
    (p_user, 3, 'strength', null),
    (p_user, 4, 'mobility', 10),
    (p_user, 5, 'strength', null),
    (p_user, 6, 'walk', 25),
    (p_user, 7, 'rest', null)
  on conflict do nothing;
end
$$;

create function private.provision_user(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id) values (p_user) on conflict do nothing;
  if not found then
    return;
  end if;
  perform private.seed_foods(p_user);
  perform private.seed_workouts(p_user);
  insert into public.reminders (user_id, kind, enabled, times, days) values
    (p_user, 'breakfast', true, '{07:00}', '{1,2,3,4,5,6,7}'),
    (p_user, 'lunch', false, '{12:30}', '{1,2,3,4,5,6,7}'),
    (p_user, 'snack', false, '{16:00}', '{1,2,3,4,5,6,7}'),
    (p_user, 'dinner', false, '{19:00}', '{1,2,3,4,5,6,7}'),
    (p_user, 'water', false, '{10:00,14:00}', '{1,2,3,4,5,6,7}'),
    (p_user, 'workout', true, '{17:00}', '{1,2,3,4,5,6}'),
    (p_user, 'weigh', true, '{06:00}', '{1,3,5}'),
    (p_user, 'sleep', true, '{22:00}', '{1,2,3,4,5,6,7}')
  on conflict do nothing;
end
$$;

-- Aplikasi personal: hanya satu akun yang boleh terdaftar.
create function private.enforce_single_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('mybody.single_account'));
  if exists (select 1 from auth.users) then
    raise exception 'single_account_only' using errcode = 'P0001';
  end if;
  return new;
end
$$;

create function private.on_user_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.provision_user(new.id);
  return new;
end
$$;

create trigger mybody_single_account before insert on auth.users
  for each row execute function private.enforce_single_account();
create trigger mybody_provision after insert on auth.users
  for each row execute function private.on_user_created();

-- Akun yang sudah ada sebelum migrasi ini dijalankan.
select private.provision_user(id) from auth.users;

revoke execute on all functions in schema private from public, anon, authenticated;

-- Halaman masuk memakai ini untuk menyembunyikan pendaftaran jika akun sudah ada.
create function public.signup_open() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from auth.users);
$$;
revoke execute on function public.signup_open() from public;
grant execute on function public.signup_open() to anon, authenticated;

-- Onboarding atomik: profil dan berat hari pertama tersimpan bersama atau tidak sama sekali.
create function public.complete_onboarding(
  p_display_name text,
  p_sex text,
  p_age integer,
  p_height_cm numeric,
  p_weight_kg numeric,
  p_start_date date,
  p_target_1_kg numeric,
  p_target_2_kg numeric,
  p_target_long_kg numeric
) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.profiles set
    display_name = btrim(p_display_name),
    sex = p_sex,
    age = p_age,
    height_cm = p_height_cm,
    start_weight_kg = p_weight_kg,
    start_date = p_start_date,
    target_1_kg = p_target_1_kg,
    target_2_kg = p_target_2_kg,
    target_long_kg = p_target_long_kg,
    onboarded_at = now()
  where user_id = (select auth.uid());
  if not found then
    raise exception 'profile_not_found';
  end if;
  insert into public.weight_logs (log_date, weight_kg, note)
  values (p_start_date, p_weight_kg, 'Berat awal program')
  on conflict (user_id, log_date) do update set weight_kg = excluded.weight_kg;
end
$$;
revoke execute on function public.complete_onboarding(text, text, integer, numeric, numeric, date, numeric, numeric, numeric) from public, anon;
grant execute on function public.complete_onboarding(text, text, integer, numeric, numeric, date, numeric, numeric, numeric) to authenticated;
