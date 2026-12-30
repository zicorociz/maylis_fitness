import { addDays, diffDays, type ISODate } from "./dates";
import { clamp, mean } from "./format";
import { dateOfDay } from "./program";

export type WeightPoint = { log_date: ISODate; weight_kg: number };
type WeightTargets = {
  start_weight_kg: number;
  target_1_kg: number;
  target_2_kg: number;
  target_long_kg: number;
};

export const bmi = (weight: number, heightCm: number) => weight / (heightCm / 100) ** 2;

export function bmiLabel(value: number): string {
  if (value < 18.5) return "Di bawah rentang normal";
  if (value < 25) return "Rentang normal";
  return "Di atas rentang normal";
}

export function weightProgress(latest: number, p: WeightTargets) {
  const targets = [
    { label: "Target awal", kg: p.target_1_kg },
    { label: "Target berikutnya", kg: p.target_2_kg },
    { label: "Target jangka panjang", kg: p.target_long_kg },
  ];
  const next = targets.find((t) => latest < t.kg) ?? null;
  const goal = next?.kg ?? p.target_long_kg;
  const span = goal - p.start_weight_kg;
  return {
    targets: targets.map((t) => ({ ...t, reached: latest >= t.kg })),
    next,
    change: latest - p.start_weight_kg,
    remaining: next ? next.kg - latest : 0,
    ratio: next && span > 0 ? clamp((latest - p.start_weight_kg) / span, 0, 1) : next ? 0 : 1,
  };
}

/** Kemiringan regresi linear dalam kg per minggu; lebih tahan fluktuasi harian daripada selisih dua titik. */
export function weeklyTrend(points: WeightPoint[]): number | null {
  if (points.length < 2) return null;
  const xs = points.map((p) => diffDays(points[0].log_date, p.log_date));
  const ys = points.map((p) => p.weight_kg);
  const mx = mean(xs)!;
  const my = mean(ys)!;
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  if (den === 0) return null;
  return (xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / den) * 7;
}

export const GAIN_MIN = 0.1;
export const GAIN_MAX = 0.25;

export type WeightAdvice = {
  status: "collecting" | "on_track" | "slow" | "fast" | "plateau" | "adjusted" | "done";
  title: string;
  body: string;
  trend: number | null;
  /** Diisi hanya jika menaikkan target kalori memang langkah yang masuk akal. */
  suggestKcal: number | null;
};

export function weightAdvice(input: {
  today: ISODate;
  weights: WeightPoint[];
  /** Kalori per hari untuk 14 hari terakhir; 0 = tidak dicatat. */
  kcal14: number[];
  kcalMin: number;
  adjustedOn: ISODate | null;
  allTargetsReached: boolean;
}): WeightAdvice {
  const { today, kcal14, kcalMin, adjustedOn } = input;
  const recent = input.weights.filter(
    (w) => w.log_date > addDays(today, -15) && w.log_date <= today,
  );
  const span = recent.length ? diffDays(recent[0].log_date, recent[recent.length - 1].log_date) : 0;
  const trend = weeklyTrend(recent);
  const base = { trend, suggestKcal: null };

  if (input.allTargetsReached)
    return {
      ...base,
      status: "done",
      title: "Semua target tercapai",
      body: "Pertahankan pola makan dan latihan. Tinjau target jangka panjang di Profile sesuai perkembangan tubuh.",
    };
  if (recent.length < 4 || span < 10 || trend === null)
    return {
      ...base,
      trend: null,
      status: "collecting",
      title: "Mengumpulkan data tren",
      body: "Timbang sekitar 3 kali seminggu, pagi setelah ke toilet dan sebelum makan. Tren terbaca setelah kira-kira dua minggu.",
    };
  if (trend > 0.4)
    return {
      ...base,
      status: "fast",
      title: "Naik lebih cepat dari panduan",
      body: "Panduan awal sekitar 0,1–0,25 kg per minggu. Tidak perlu menambah kalori lagi; pastikan latihan tetap jalan.",
    };
  if (trend >= GAIN_MIN)
    return {
      ...base,
      status: "on_track",
      title: "Kenaikan sesuai panduan",
      body: "Pertahankan pola makan saat ini. Naik turun harian itu wajar, yang penting arah trennya.",
    };
  if (trend > 0.05)
    return {
      ...base,
      status: "slow",
      title: "Naik pelan, tetap di jalur",
      body: "Berat bergerak naik sedikit di bawah panduan. Jaga porsi makan dan lihat lagi minggu depan.",
    };

  if (adjustedOn && diffDays(adjustedOn, today) < 14)
    return {
      ...base,
      status: "adjusted",
      title: "Target kalori baru saja dinaikkan",
      body: "Beri waktu sekitar dua minggu sebelum menilai hasilnya.",
    };
  const logged = kcal14.filter((k) => k > 0);
  const avg = mean(logged) ?? 0;
  if (logged.length < 10)
    return {
      ...base,
      status: "plateau",
      title: "Berat belum naik dua minggu ini",
      body: `Makanan baru tercatat ${logged.length} dari 14 hari. Lengkapi catatan dulu supaya penyebabnya jelas sebelum menambah porsi.`,
    };
  if (avg < kcalMin)
    return {
      ...base,
      status: "plateau",
      title: "Berat belum naik dua minggu ini",
      body: `Rata-rata asupan sekitar ${Math.round(avg)} kkal, masih di bawah target ${kcalMin} kkal. Kejar target yang ada dulu.`,
    };
  return {
    ...base,
    status: "plateau",
    title: "Berat belum naik dua minggu ini",
    body: "Asupan sudah sesuai target dan catatannya konsisten. Pertimbangkan menambah sekitar 150–200 kkal per hari. Jika berat terus turun tanpa sebab jelas, konsultasikan ke dokter.",
    suggestKcal: 150,
  };
}

export const MILESTONES = [1, 30, 60, 90] as const;

/** Catatan terdekat dari hari ke-N, maksimal selisih 5 hari. Hari ke-1 hanya melihat ke depan. */
export function milestoneRecord<T extends { log_date: ISODate }>(
  records: T[],
  start: ISODate,
  day: number,
): T | null {
  const target = dateOfDay(start, day);
  let best: T | null = null;
  let bestGap = 6;
  for (const r of records) {
    const offset = diffDays(target, r.log_date);
    if (day === 1 && offset < 0) continue;
    if (Math.abs(offset) < bestGap) {
      best = r;
      bestGap = Math.abs(offset);
    }
  }
  return best;
}
