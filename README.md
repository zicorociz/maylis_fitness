# MyBody Journey

Aplikasi web pribadi untuk memantau berat badan, makan, latihan tanpa alat, dan kebiasaan sehat selama 90 hari.
Satu akun, data privat, mobile-first, dengan mode gelap.

React 19 · TypeScript · Vite · Tailwind CSS 4 · Motion · TanStack Query · Recharts · Supabase (Auth, PostgreSQL, Storage)

## Fitur

| Menu      | Isi                                                                                                                     |
| --------- | ----------------------------------------------------------------------------------------------------------------------- |
| Dashboard | Berat dan target, kalori, protein, air, latihan hari ini, checklist kebiasaan, streak, kalender 90 hari, lima grafik    |
| Nutrition | Catatan makan per waktu makan, 59 makanan Indonesia yang bisa diedit, favorit, riwayat, salin menu, air, biaya tambahan |
| Workout   | Jadwal mingguan, rotasi Workout A/B, catatan set, timer istirahat, tingkat kesulitan, riwayat, grafik repetisi          |
| Progress  | Berat, lingkar tubuh, foto privat, perbandingan hari 1/30/60/90, laporan mingguan                                       |
| Profile   | Target, program tiga fase, pengingat, database makanan, tema, unduh data                                                |

## Menyiapkan (sekali saja)

1. Buat project baru di [supabase.com](https://supabase.com). Jangan memakai project aplikasi lain, karena migrasi ini
   membatasi seluruh project ke **satu akun**.
2. Di **SQL Editor**, jalankan isi tiga berkas di `supabase/migrations/` satu per satu, sesuai urutan nama.
3. Salin konfigurasi publik dari **Project Settings → API Keys**:

   ```sh
   cp .env.example .env.local
   ```

4. Jalankan aplikasi:

   ```sh
   npm install
   npm run dev
   ```

5. Buka http://localhost:5173 dan **segera buat akun Anda**. Pendaftar pertama menjadi satu-satunya pemilik.
   Setelah itu, matikan juga **Authentication → Sign In / Providers → Allow new users to sign up**.

## Deploy ke Vercel

1. Impor repo ini. Framework terdeteksi sebagai Vite, dan `vercel.json` sudah mengatur rute serta header keamanan.
2. Isi environment variable `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Di Supabase, **Authentication → URL Configuration**, isi Site URL dengan alamat Vercel Anda. Tautan konfirmasi email
   dan lupa kata sandi bergantung pada ini.
4. Buka alamatnya di ponsel, lalu pilih "Tambahkan ke layar utama".

Jika Supabase memakai domain kustom, tambahkan domain itu ke `connect-src` di `vercel.json`.

## Keamanan data

- RLS aktif di semua tabel. Pengguna yang belum masuk tidak punya hak baca sama sekali.
- Relasi antartabel menyertakan `user_id`, jadi baris milik akun lain tidak bisa dirujuk.
- Foto ada di bucket privat dan diunduh dengan sesi pengguna, bukan lewat URL yang bisa dibagikan. Foto diperkecil dan
  metadata EXIF (termasuk lokasi) dibuang di perangkat sebelum diunggah.
- Hanya kunci publik yang dipakai di browser. Jangan pernah menaruh `service_role` di variabel `VITE_*`.

## Tampilan dan gerak

Semua ilustrasi adalah SVG buatan sendiri di `src/components/art/`, tanpa berkas gambar dan tanpa permintaan ke situs lain.
Durasi, easing, dan aturan geraknya ada di [docs/motion.md](docs/motion.md); nilainya di `src/lib/motion.ts` dan `src/styles.css`.

## Aturan perhitungan

Logikanya ada di `src/lib/` sebagai fungsi murni dan diuji di `tests/unit/`.

- **Progres berat**: dari berat awal ke target terdekat yang belum tercapai.
- **Tren**: regresi linear 14 hari, minimal 4 kali timbang dengan rentang 10 hari. Panduannya 0,1–0,25 kg per minggu.
- **Saran tambah 150–200 kkal**: hanya muncul jika berat tidak naik, makanan tercatat minimal 10 dari 14 hari, dan
  asupan sudah mencapai target. Setelah target dinaikkan, saran menunggu 14 hari.
- **Kebiasaan**: tercentang otomatis dari catatan; centang manual selalu menang. Hari istirahat dan latihan yang
  dihentikan karena kondisi tubuh tidak dihitung.
- **Streak**: hari aktif berarti minimal 50% kebiasaan. Satu hari terlewat tidak memutus, dua hari berturut-turut memutus.
- **Rotasi latihan**: hari kekuatan bergantian A, B, A, B sejak tanggal mulai.

## Pengingat

Pengingat di dalam aplikasi muncul selama aplikasi terbuka, termasuk di tab latar belakang. Supaya tetap berbunyi saat
aplikasi ditutup, unduh berkas kalender (.ics) dari halaman Pengingat dan tambahkan ke kalender ponsel.

## Pengujian

```sh
npm run check
```

Menjalankan typecheck, lint, tes logika, tes database (migrasi asli di PGlite, tanpa Docker), dan build.

Tes e2e memakai Supabase lokal lewat Docker dan [Supabase CLI](https://supabase.com/docs/guides/local-development) v3.
Tes ini **menghapus semua akun**, jadi menolak berjalan selain di `localhost`.

```sh
npx supabase start
```

Isi `.env.local` dengan URL dan kunci anon lokal, dan `.env.e2e.local` dengan `SUPABASE_SERVICE_ROLE_KEY` lokal, lalu:

```sh
npm run test:e2e
```

## Catatan kesehatan

Nilai nutrisi adalah perkiraan. Program ini berfokus pada kesehatan dan komposisi tubuh, tidak menjanjikan pertambahan
tinggi badan, dan bukan pengganti nasihat dokter atau ahli gizi.
