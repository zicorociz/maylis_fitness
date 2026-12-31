# Arah visual dan gerak

## Gagasan

**Sembilan puluh hari sebagai satu musim tanam.** Program digambarkan sebagai jalan setapak di sawah terasering.
Tiga undakan sama dengan tiga fase program dan tiga batang di logo. Bibit menjadi hijau, lalu menguning di belakang pejalan.

Aturannya satu: **ilustrasi utama harus membaca data.** Kalau angkanya tidak berubah, gambarnya juga tidak.

| Ilustrasi            | Data yang dibaca                                        |
| -------------------- | ------------------------------------------------------- |
| Sawah terasering     | Hari program, dan jam di perangkat untuk warna langit   |
| Piring               | Waktu makan yang tercatat; tepinya kalori dibagi target |
| Gelas dan petak air  | Air yang tercatat dibagi target                         |
| Batang padi berskala | Berat awal, berat terbaru, dan tiga target              |
| Padi mingguan        | Persentase kebiasaan per hari                           |
| Peraga gerakan       | Latihan di jadwal hari itu                              |
| Peta tubuh           | Bagian tubuh yang sedang dipilih                        |
| Lengkung hari        | Pengingat yang aktif hari ini dan jam sekarang          |

## Easing

| Nama     | Nilai                           | Dipakai untuk                          |
| -------- | ------------------------------- | -------------------------------------- |
| Mendarat | `cubic-bezier(.22, 1, .36, 1)`  | Semua yang masuk atau berpindah tempat |
| Berayun  | `cubic-bezier(.65, 0, .35, 1)`  | Pejalan dari satu hari ke hari lain    |
| Memantul | `cubic-bezier(.34, 1.5, .5, 1)` | Lauk jatuh ke piring, tanda centang    |
| Alami    | `ease-in-out`, bolak-balik      | Gerak yang berulang terus              |

## Gerak sekali jalan

| Elemen                   | Arah                                | Durasi          | Pemicu                   |
| ------------------------ | ----------------------------------- | --------------- | ------------------------ |
| Pejalan dan padi         | Menyusuri jalan; padi berubah warna | 2,6 dtk         | Dashboard dibuka         |
| Pejalan di halaman masuk | Hari 1 sampai 90                    | 13 dtk          | Halaman dibuka           |
| Kartu                    | Naik 20 px dan muncul               | 0,5 dtk         | Masuk layar saat digulir |
| Petak dan daftar         | Sama, berjarak 0,07 dtk             | 0,5 dtk         | Masuk layar saat digulir |
| Ilustrasi kepala halaman | Naik 26 px, membesar dari 94%       | 0,9 dtk         | Halaman dibuka           |
| Batang padi              | Batang tumbuh, daun, lalu bulir     | 1,9 dtk         | Tab Berat dibuka         |
| Angka besar              | Berjalan ke nilai baru              | 0,9 dtk         | Nilai berubah            |
| Garis dan batang grafik  | Tergambar                           | 0,9–1,1 dtk     | Grafik dibuka            |
| Pergantian halaman       | Lama memudar, baru muncul           | 0,12 + 0,32 dtk | Pindah menu              |

## Gerak berulang

| Elemen                 | Arah                              | Satu arah         |
| ---------------------- | --------------------------------- | ----------------- |
| Matahari               | Naik turun 16 px                  | 9 dtk             |
| Awan                   | Mendatar 110 px                   | 42 dtk            |
| Kabut                  | Mendatar 18%                      | 18 dtk            |
| Burung kuntul          | Melintas kiri ke kanan            | 26 dtk            |
| Bayangan awan          | Melintas di atas sawah            | 24 dtk            |
| Daun latar depan       | Mengayun 8°                       | 5,4 dtk, bergeser |
| Bendera hari 30 dan 60 | Berkibar                          | 2,8 dtk           |
| Gradasi langit         | Dua warna bergantian              | 16 dtk            |
| Gradasi kepala halaman | Bergeser mendatar                 | 18 dtk            |
| Ombak di gelas         | Mendatar, dua lapis berlawanan    | 3,6 dan 5,2 dtk   |
| Peraga gerakan         | Mengikuti tempo latihan, ada jeda | 1,2–2 dtk         |

## Gerak karena interaksi

| Elemen               | Yang terjadi                                                    | Durasi       |
| -------------------- | --------------------------------------------------------------- | ------------ |
| Tombol               | Mengecil ke 96% saat ditekan; ikon membesar                     | 0,08–0,2 dtk |
| Petak ringkasan      | Terangkat 4 px dan bayangannya menebal                          | 0,35 dtk     |
| Penanda menu         | Bergeser ke menu yang dipilih                                   | 0,5 dtk      |
| Lauk di piring       | Jatuh ke piring setelah catatan tersimpan                       | 0,7 dtk      |
| Permukaan air        | Naik setelah air dicatat                                        | 1,3 dtk      |
| Pita ukur            | Mengecil dan melingkari bagian yang dipilih                     | 0,6 dtk      |
| Latar peraga latihan | Berubah emas setelah semua set tercatat                         | 0,7 dtk      |
| Paralaks sawah       | Lapisan jauh lebih lambat saat digulir dan saat kursor bergerak | Pegas        |

## Batas

- **Kurangi gerakan**: bila `prefers-reduced-motion` aktif, semua gerak berulang berhenti, elemen langsung berada di
  posisi akhir, dan peraga latihan tampil diam di posisi puncak.
- **Di luar layar**: komponen `Ambient` menjeda animasi begitu ilustrasinya tidak terlihat.
- **Yang dianimasikan**: `transform` dan `opacity`. Pengecualian: lebar batang progres, tinggi air, warna, dan garis SVG kecil.
- **Pembaca layar**: ilustrasi disembunyikan (`aria-hidden`), kecuali padi mingguan dan peraga gerakan yang punya teks pengganti.
