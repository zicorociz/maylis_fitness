import { useAnimationFrame, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { cx } from "@/components/ui";
import { MOVES, type Move, type P, type Pose } from "./moves";

const THIGH = 28;
const SHIN = 28;
const UPPER = 19;
const FORE = 19;
const TOE: P = [10, 4];

const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const f = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

/** Sendi tengah dari dua ruas berpanjang tetap; ujungnya ditarik mendekat bila di luar jangkauan. */
function reach(from: P, to: P, a: number, b: number, bend: number): [P, P] {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const raw = Math.hypot(dx, dy) || 1;
  const d = Math.min(raw, a + b - 0.05);
  const ux = dx / raw;
  const uy = dy / raw;
  const along = (a * a - b * b + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, a * a - along * along)) * bend;
  return [
    [from[0] + ux * along - uy * off, from[1] + uy * along + ux * off],
    [from[0] + ux * d, from[1] + uy * d],
  ];
}

function blend(a: Pose, b: Pose, t: number): Required<Omit<Pose, "elbowN">> & { elbowN?: P } {
  return {
    hip: mix(a.hip, b.hip, t),
    chest: mix(a.chest, b.chest, t),
    head: mix(a.head, b.head, t),
    handN: mix(a.handN, b.handN, t),
    handF: mix(a.handF, b.handF, t),
    footN: mix(a.footN, b.footN, t),
    footF: mix(a.footF, b.footF, t),
    toeN: mix(a.toeN ?? TOE, b.toeN ?? TOE, t),
    toeF: mix(a.toeF ?? TOE, b.toeF ?? TOE, t),
    spine: mix(a.spine ?? [0, 0], b.spine ?? [0, 0], t),
    elbowN: a.elbowN && b.elbowN ? mix(a.elbowN, b.elbowN, t) : undefined,
  };
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function shapes(move: Move, seconds: number) {
  const n = move.poses.length;
  const clock = (seconds / move.tempo) % n;
  const i = Math.floor(clock);
  // Sebagian waktu dipakai menahan posisi, seperti repetisi yang dilakukan pelan.
  const hold = move.tempo > 1 ? 0.24 : 0;
  const t = Math.min(1, (clock - i) / (1 - hold));
  const p = blend(move.poses[i], move.poses[(i + 1) % n], move.tempo > 1 ? ease(t) : t);
  const [eN, eF, kN, kF] = move.bend;
  const s = move.front?.shoulder ?? 0;
  const h = move.front?.hip ?? 0;
  const shoulderN = add(p.chest, [s, move.front ? 3 : 1]);
  const shoulderF = add(p.chest, [-s, move.front ? 3 : 1]);
  const hipN = add(p.hip, [h, 0]);
  const hipF = add(p.hip, [-h, 0]);
  const [elbowN, handN] = p.elbowN
    ? [p.elbowN, p.handN]
    : reach(shoulderN, p.handN, UPPER, FORE, eN);
  const [elbowF, handF] = reach(shoulderF, p.handF, UPPER, FORE, eF);
  const [kneeN, footN] = reach(hipN, p.footN, THIGH, SHIN, kN);
  const [kneeF, footF] = reach(hipF, p.footF, THIGH, SHIN, kF);
  const belly = add(mix(p.hip, p.chest, 0.5), p.spine);
  const head = add(p.chest, p.head);
  const half = (a: P, b: P): P => mix(a, b, 0.62);
  return {
    legF: `M${f(hipF)}L${f(kneeF)}L${f(footF)}`,
    legN: `M${f(hipN)}L${f(kneeN)}L${f(footN)}`,
    shortF: `M${f(hipF)}L${f(half(hipF, kneeF))}`,
    shortN: `M${f(hipN)}L${f(half(hipN, kneeN))}`,
    shoeF: `M${f(footF)}L${f(add(footF, move.front ? [-2, 3] : p.toeF))}`,
    shoeN: `M${f(footN)}L${f(add(footN, move.front ? [2, 3] : p.toeN))}`,
    armF: `M${f(shoulderF)}L${f(elbowF)}L${f(handF)}`,
    armN: `M${f(shoulderN)}L${f(elbowN)}L${f(handN)}`,
    sleeveF: `M${f(shoulderF)}L${f(mix(shoulderF, elbowF, 0.5))}`,
    sleeveN: `M${f(shoulderN)}L${f(mix(shoulderN, elbowN, 0.5))}`,
    torso: `M${f(p.hip)}Q${f(add(belly, p.spine))} ${f(p.chest)}`,
    neck: `M${f(p.chest)}L${f(head)}`,
    head,
    /** Rambut selalu di belakang arah wajah. */
    turn: (Math.atan2(p.head[1], p.head[0]) * 180) / Math.PI + 90,
  };
}

const Prop = ({ kind }: { kind?: Move["prop"] }) => {
  switch (kind) {
    case "bench":
      return (
        <g>
          <path d="M126 90V130M170 90V130" className="prop-dark" strokeWidth="5" />
          <rect x="118" y="83" width="60" height="9" rx="4" className="prop" />
        </g>
      );
    case "wall":
      return <path d="M136 -8V130" className="prop-line" strokeWidth="6" />;
    case "back":
      return <rect x="34" y="-12" width="132" height="142" rx="8" className="prop-panel" />;
    case "door":
      return <path d="M68 130V-6H52V130" className="prop-line" strokeWidth="5" fill="none" />;
    case "mat":
      return <rect x="16" y="130" width="168" height="5" rx="2.5" className="mat" />;
    default:
      return null;
  }
};

/**
 * Peraga gerakan. Berhenti saat keluar layar; bila "kurangi gerakan" aktif, tampil diam
 * pada posisi puncak supaya tetap bisa dicontoh.
 */
export function Figure({
  slug,
  className,
  label,
  frozen = false,
}: {
  slug: string;
  className?: string;
  label?: string;
  /** Diam di posisi puncak, untuk gambar kecil di daftar. */
  frozen?: boolean;
}) {
  const move = MOVES[slug];
  const root = useRef<SVGSVGElement>(null);
  const parts = useRef<Record<string, SVGElement | null>>({});
  const visible = useInView(root, { margin: "60px" });
  const still = useReducedMotion() || frozen;
  const clock = useRef(0);

  const draw = (seconds: number) => {
    if (!move) return;
    const { head, turn, ...paths } = shapes(move, seconds);
    for (const [k, d] of Object.entries(paths)) parts.current[k]?.setAttribute("d", d);
    parts.current.head?.setAttribute(
      "transform",
      `translate(${f(head)}) rotate(${turn.toFixed(1)})`,
    );
  };
  useEffect(() => {
    clock.current = 0;
    // Posisi puncak = titik kunci kedua.
    draw(still && move ? move.tempo : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, still]);
  useAnimationFrame((_, delta) => {
    if (still || !visible) return;
    clock.current += Math.min(delta, 60) / 1000;
    draw(clock.current);
  });

  if (!move) return null;
  const front = Boolean(move.front);
  const lying = move.poses[0].chest[1] > 115;
  const wide = front && !move.top;
  const part = (name: string, cls: string, width: number) => (
    <path
      ref={(el) => {
        parts.current[name] = el;
      }}
      className={cls}
      strokeWidth={width}
    />
  );
  const mirrored = move.top ? "rotate(90 100 75)" : undefined;
  return (
    <svg
      ref={root}
      viewBox="0 -14 200 154"
      className={cx("figure overflow-visible", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {!move.top && <ellipse cx="100" cy="132" rx="70" ry="5" className="figure-shadow" />}
      {move.top ? (
        <rect x="14" y="44" width="172" height="62" rx="9" className="mat" />
      ) : (
        <Prop kind={move.prop} />
      )}
      <g transform={mirrored} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {part("armF", front ? "skin" : "skin-far", 7)}
        {part("sleeveF", front ? "shirt" : "shirt-far", 9.5)}
        {part("legF", front ? "skin" : "skin-far", 8.5)}
        {part("shortF", front ? "shorts" : "shorts-far", 12)}
        {part("shoeF", front ? "shoe" : "shoe-far", 7)}
        {part("legN", "skin", 8.5)}
        {part("shoeN", "shoe", 7)}
        {part("neck", "skin", 7)}
        {part("torso", "shirt", wide || move.top ? 27 : 18)}
        {part("shortN", "shorts", 12.5)}
        <g
          ref={(el) => {
            parts.current.head = el;
          }}
        >
          {front && !move.top ? (
            <>
              <circle r="10.5" cy="-1.5" className="hair" />
              <circle cy="-12.5" r="4.6" className="hair" />
              <ellipse rx="7.6" ry="8.2" cy="1.4" className="face" />
              <path d="M-8-1C-6-9 6-9 8-1 3-5-3-5-8-1Z" className="hair" />
            </>
          ) : move.top ? (
            <>
              <circle r="9.4" className="hair" />
              <circle cy="4" r="4.6" className="hair-light" />
            </>
          ) : (
            <>
              <circle r="9" className="face" />
              <path
                d="M7-6C4-12-8-12-10-3-11 4-7 8-3 9-5 3-4-1 0-2 4-2 7-3 7-6Z"
                className="hair"
              />
              {!lying && <circle cx="-11.5" cy="-4" r="4.8" className="hair" />}
            </>
          )}
        </g>
        {part("armN", "skin", 7)}
        {part("sleeveN", "shirt-near", 9.5)}
      </g>
    </svg>
  );
}

export const hasFigure = (slug: string) => slug in MOVES;
