import * as m from "motion/react-m";
import { useId } from "react";
import { Ambient } from "@/components/motion";
import { cx } from "@/components/ui";
import { EASE_OUT } from "@/lib/motion";
import { kg } from "@/lib/format";

const TOP = 44;
const SOIL = 262;

/** Satu batang padi yang tumbuh dari berat awal menuju tiga target. Skalanya sesuai angka sebenarnya. */
export function GrowthPlant({
  start,
  current,
  targets,
  className,
}: {
  start: number;
  current: number;
  targets: number[];
  className?: string;
}) {
  const id = useId();
  const goal = Math.max(...targets);
  const span = Math.max(0.1, goal - start);
  const yOf = (w: number) => SOIL - 26 - ((w - start) / span) * (SOIL - 26 - TOP);
  const ratio = Math.min(1.04, Math.max(0, (current - start) / span));
  const tip = yOf(start + ratio * span);
  const height = SOIL - tip;
  const leaves = Array.from({ length: Math.max(2, Math.round(height / 25)) }, (_, i) => {
    const y = SOIL - 10 - i * 23;
    return { y, side: i % 2 ? 1 : -1, size: 1 - i * 0.05 };
  }).filter((l) => l.y > tip + 14);
  const grains = 5 + Math.round(ratio * 8);
  return (
    <Ambient className={cx("growth", className)}>
      <svg viewBox="0 0 270 290" className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#2f8f4a" />
            <stop offset="1" stopColor="#a5d86a" />
          </linearGradient>
        </defs>
        {[start, ...targets].map((w, i) => {
          const reached = current >= w;
          return (
            <g key={`${w}-${i}`} data-reached={reached || undefined} className="tick">
              <path d={`M64 ${yOf(w)}H206`} />
              <circle cx="206" cy={yOf(w)} r="5" />
              <text x="219" y={yOf(w) + 4.5}>
                {kg(w)}
              </text>
            </g>
          );
        })}
        <ellipse cx="124" cy={SOIL + 7} rx="86" ry="15" fill="#0a4a35" opacity=".25" />
        <path
          d={`M44 ${SOIL}C60 ${SOIL - 15} 188 ${SOIL - 15} 204 ${SOIL} 206 ${SOIL + 17} 42 ${SOIL + 17} 44 ${SOIL}Z`}
          fill="#6b4a2e"
        />
        <path
          d={`M44 ${SOIL}C60 ${SOIL - 15} 188 ${SOIL - 15} 204 ${SOIL} 190 ${SOIL + 6} 58 ${SOIL + 6} 44 ${SOIL}Z`}
          fill="#8a6440"
        />
        <g className="plant-sway">
          <m.path
            key={tip}
            d={`M124 ${SOIL}C121 ${SOIL - height * 0.4} 128 ${SOIL - height * 0.7} 124 ${tip}`}
            stroke={`url(#${id})`}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.5, ease: EASE_OUT, delay: 0.2 }}
          />
          {leaves.map((l, i) => (
            <m.g
              key={l.y}
              style={{ transformOrigin: `124px ${l.y}px` }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.45 + i * 0.12 }}
            >
              <path
                transform={`translate(124 ${l.y}) scale(${l.side * l.size} ${l.size})`}
                d="M0 0C10-22 30-36 62-34 44-26 20-14 0 0Z"
                fill={i % 3 === 0 ? "#2f8f4a" : i % 3 === 1 ? "#58ad52" : "#7cc658"}
              />
            </m.g>
          ))}
          <m.g
            key={`g${tip}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE_OUT, delay: 1.2 }}
          >
            <path
              d={`M124 ${tip}C126 ${tip - 14} 138 ${tip - 22} ${140 + ratio * 14} ${tip - 6 + ratio * 14}`}
              stroke="#c99632"
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
            />
            {Array.from({ length: grains }, (_, i) => {
              const t = (i + 1) / grains;
              const x = 124 + t * (16 + ratio * 14);
              const y = tip - Math.sin(t * Math.PI * 0.78) * 19 + t * t * (8 + ratio * 14);
              return (
                <ellipse
                  key={i}
                  cx={x + (i % 2 ? 3 : -3)}
                  cy={y + (i % 2 ? 3 : -1)}
                  rx="3.1"
                  ry="5.4"
                  fill={i % 2 ? "#e8b13a" : "#f5cd63"}
                  transform={`rotate(${20 + t * 40} ${x} ${y})`}
                />
              );
            })}
          </m.g>
        </g>
      </svg>
    </Ambient>
  );
}

/** Satu batang padi per hari: makin tinggi makin banyak kebiasaan terlaksana. */
export function WeekStalks({
  days,
  className,
}: {
  days: { label: string; ratio: number | null; today?: boolean }[];
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={`Kebiasaan per hari: ${days
        .map((d) => `${d.label} ${d.ratio === null ? "belum" : `${Math.round(d.ratio * 100)}%`}`)
        .join(", ")}`}
      className={cx("week-stalks grid grid-cols-7 items-end", className)}
    >
      {days.map((d, i) => {
        const h = d.ratio === null ? 0 : 16 + d.ratio * 68;
        const y = 100 - h;
        const ripe = (d.ratio ?? 0) >= 0.85;
        return (
          <div key={i} className="text-center">
            <svg viewBox="0 0 40 106" className="mx-auto h-24 w-full overflow-visible" aria-hidden>
              <ellipse
                cx="20"
                cy="101"
                rx="16"
                ry="4"
                fill="var(--brand)"
                opacity={d.today ? 0.4 : 0.16}
              />
              {d.ratio === null ? (
                <circle cx="20" cy="99" r="2.6" fill="var(--muted)" opacity=".4" />
              ) : (
                <m.g
                  style={{ transformOrigin: "20px 100px" }}
                  initial={{ scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.1 + i * 0.08 }}
                >
                  <path
                    d={`M20 100C18 ${100 - h * 0.5} 21 ${100 - h * 0.8} 20 ${y}`}
                    stroke={ripe ? "#b9a13c" : "#3f9a56"}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {h > 26 && (
                    <path d={`M20 ${100 - h * 0.2}q-4-13-15-15 4 10 15 15Z`} fill="#2f8f4a" />
                  )}
                  {h > 40 && (
                    <path d={`M20 ${100 - h * 0.42}q4-13 15-15-4 10-15 15Z`} fill="#58ad52" />
                  )}
                  {ripe ? (
                    <g fill="#f0bd45">
                      {[0, 1, 2, 3, 4].map((n) => (
                        <ellipse
                          key={n}
                          cx={20 + n * 3}
                          cy={y - 5 + n * n * 1.1}
                          rx="2.6"
                          ry="4.6"
                          transform={`rotate(${24 + n * 12} ${20 + n * 3} ${y - 5 + n * n * 1.1})`}
                        />
                      ))}
                    </g>
                  ) : (
                    <path
                      d={`M20 ${y + 2}q-7-6-6-14 7 4 6 14ZM20 ${y + 2}q6-5 7-12-7 3-7 12Z`}
                      fill="#8fcf68"
                    />
                  )}
                </m.g>
              )}
            </svg>
            <span className={cx("text-xs", d.today ? "font-bold text-ink" : "text-muted")}>
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
