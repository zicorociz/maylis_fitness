/**
 * Geometri sawah terasering. Tiga undakan yang naik = tiga fase program = tiga batang di logo.
 * Semua bentuk dihitung dari dua rumus, jadi jalan setapak, padi, dan pejalan selalu menempel di tanah.
 */
export type Point = [number, number];
export type Tuft = { x: number; y: number; size: number; at: number; lean: number };
export type Terrain = {
  w: number;
  h: number;
  bands: { surface: string; wall: string; edge: string }[];
  tufts: Tuft[][];
  stones: Point[];
  ridge: (u: number) => number;
  at: (day: number) => Point;
};

const step = (u: number, center: number) => 1 / (1 + Math.exp(-(u - center) / 0.045));
const shelf = (u: number) => (step(u, 0.22) + step(u, 0.53) + step(u, 0.83)) / 3;
const random = (seed: number) => {
  const v = Math.sin(seed * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

export function buildTerrain(w: number, h: number, bandCount: number): Terrain {
  const ridge = (u: number) => h * (0.7 - 0.5 * shelf(u)) + Math.sin(u * 9) * h * 0.012;
  const front = (u: number) => h * (1.06 - 0.14 * shelf(u));
  const wave = (u: number, d: number) => Math.sin(u * 8 + d * 9) * h * 0.012 * d;
  const ground = (u: number, depth: number) =>
    ridge(u) + (front(u) - ridge(u)) * depth ** 1.2 + wave(u, depth);

  const steps = Array.from({ length: 41 }, (_, i) => i / 40);
  const line = (depth: number, lift = 0) =>
    steps.map((u) => `${(u * w).toFixed(1)} ${(ground(u, depth) - lift).toFixed(1)}`).join("L");
  const depths = Array.from({ length: bandCount }, (_, i) => i / bandCount);
  const bands = depths.map((d) => {
    const thick = h * (0.014 + d * 0.03);
    const close = `L${w} ${h + 4}L0 ${h + 4}Z`;
    return {
      wall: `M${line(d, thick)}${close}`,
      edge: `M${line(d, thick)}`,
      surface: `M${line(d)}${close}`,
    };
  });

  /** t 0–1 sepanjang program: dari kiri bawah berkelok naik ke kanan atas. */
  const trail = (t: number): Point => {
    const u = 0.07 + 0.81 * t + 0.045 * Math.sin(t * Math.PI * 5);
    const depth = 0.8 - 0.66 * t + 0.07 * Math.sin(t * Math.PI * 4 + 1);
    return [u * w, ground(u, depth)];
  };
  const at = (day: number) => trail(Math.min(1, Math.max(0, (day - 1) / 89)));
  const stones = Array.from({ length: 90 }, (_, i) => at(i + 1));

  const tufts = depths.map((d, k) => {
    const next = (k + 1) / bandCount;
    const rows = k < 2 ? 1 : 2;
    const list: Tuft[] = [];
    for (let r = 0; r < rows; r++) {
      const depth = d + (next - d) * (0.28 + r * 0.36);
      const gap = h * (0.055 + depth * 0.06);
      for (let x = gap * (0.3 + 0.5 * r); x < w; x += gap) {
        const id = k * 97 + r * 31 + x;
        const px = x + (random(id) - 0.5) * gap * 0.35;
        const y = ground(px / w, depth);
        const size = h * (0.034 + depth * 0.05);
        const clear = stones.every(([sx, sy]) => Math.hypot(sx - px, (sy - y) * 1.6) > size * 0.9);
        if (!clear) continue;
        // Hari ketika pejalan melewati rumpun ini: perkiraan dari posisi mendatarnya.
        list.push({ x: px, y, size, at: 1 + (px / w) * 89, lean: (random(id + 5) - 0.5) * 14 });
      }
    }
    return list;
  });
  return { w, h, bands, tufts, stones, ridge, at };
}

export const WIDE = buildTerrain(1000, 340, 6);
export const TALL = buildTerrain(480, 340, 6);
