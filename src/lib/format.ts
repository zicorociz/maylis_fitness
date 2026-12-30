const nf = (max: number, min = 0) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: max, minimumFractionDigits: min });
const int = nf(0);
const one = nf(1);
const kgFmt = nf(2, 1);

export const num = (n: number) => int.format(n);
export const dec = (n: number) => one.format(n);
export const kg = (n: number) => kgFmt.format(n);
export const rupiah = (n: number) => `Rp${int.format(n)}`;
export const liters = (ml: number) => nf(2).format(ml / 1000);

export function signed(n: number, format: (n: number) => string = kg): string {
  const text = format(Math.abs(n));
  if (Number(n.toFixed(2)) === 0) return format(0);
  return n > 0 ? `+${text}` : `−${text}`;
}

/** Menerima koma atau titik sebagai desimal ("46,5" / "46.5"). null jika bukan angka. */
export function parseNumber(input: string): number | null {
  const clean = input.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  return Number(clean);
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : null);
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Garis bantu grafik dengan angka bulat yang enak dibaca (…, 0,25, 0,5, 1, 2, 5, 10, …). */
export function niceTicks(lo: number, hi: number, count = 4): number[] {
  const raw = Math.max(hi - lo, 0.4) / count;
  const base = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((m) => m * base >= raw * 0.999) ?? 10) * base;
  const first = Math.floor(lo / step + 1e-9);
  const last = Math.max(first + 1, Math.ceil(hi / step - 1e-9));
  return Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toFixed(4)),
  );
}
