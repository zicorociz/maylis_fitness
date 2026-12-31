import { useId } from "react";
import { Ambient } from "@/components/motion";
import { cx } from "@/components/ui";
import type { MealType } from "@/lib/habits";

/**
 * Piring hari ini. Tiap waktu makan yang tercatat menambah satu lauk, dan tepi piring
 * terisi mengikuti kalori terhadap target.
 */
export function Plate({
  meals,
  ratio,
  className,
}: {
  meals: Record<MealType, boolean>;
  ratio: number;
  className?: string;
}) {
  const id = useId();
  const pct = Math.min(1, Math.max(0, ratio)) * 100;
  const on = (type: MealType) => ({ "data-on": meals[type] || undefined }) as object;
  return (
    <Ambient className={cx("plate", className)}>
      <svg viewBox="0 0 340 230" className="w-full overflow-visible">
        <defs>
          <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4fae62" />
            <stop offset="1" stopColor="#0f6e48" />
          </linearGradient>
          <radialGradient id={`${id}p`} cx=".4" cy=".3" r=".9">
            <stop offset="0" stopColor="#fff" />
            <stop offset="1" stopColor="#dfe8e3" />
          </radialGradient>
        </defs>
        <g className="leaf-under">
          <path
            d="M12 150C40 60 170 20 330 52 318 140 190 220 60 204 34 200 18 178 12 150Z"
            fill={`url(#${id}l)`}
          />
          <path
            d="M14 152C110 130 220 90 328 54M70 138l-8 58M112 126l4 80M156 112l20 84M200 98l34 74M244 84l40 56M96 130l-26-54M140 118l-24-66M184 104l-18-66M228 90l-12-52M272 75l-6-34"
            stroke="#c9efc0"
            strokeOpacity=".4"
            strokeWidth="1.8"
            fill="none"
          />
        </g>
        <ellipse cx="172" cy="146" rx="122" ry="62" fill="#06231a" opacity=".28" />
        <ellipse cx="170" cy="130" rx="122" ry="66" fill="#c3d1cb" />
        <ellipse cx="170" cy="124" rx="122" ry="66" fill={`url(#${id}p)`} />
        <ellipse
          cx="170"
          cy="124"
          rx="112"
          ry="59.5"
          fill="none"
          stroke="#e3e9e5"
          strokeWidth="8"
        />
        <ellipse
          cx="170"
          cy="124"
          rx="112"
          ry="59.5"
          fill="none"
          stroke="var(--c-kcal)"
          strokeWidth="8"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${pct} 100`}
          className={cx("rim", pct === 0 && "opacity-0")}
        />
        <ellipse cx="170" cy="125" rx="94" ry="47" fill="#eef3f0" />
        <ellipse cx="170" cy="128" rx="94" ry="45" fill="#fbfdfb" />

        <g className="portion" {...on("lunch")} style={{ transformOrigin: "178px 116px" }}>
          <path
            className="ghost"
            d="M132 116C134 76 156 62 180 62S224 78 226 116 134 134 132 116Z"
          />
          <g className="food">
            <path d="M130 117C132 74 156 60 180 60s46 16 48 57c-10 20-88 20-98 0Z" fill="#fffef6" />
            <path
              d="M130 117c8 14 90 14 98 0 0 3-2 6-5 8-20 14-70 14-90 0-2-2-3-5-3-8Z"
              fill="#e6dfc6"
            />
            <path
              d="M152 92l6-2M168 76l6 1M190 80l6-2M204 98l5-2M176 98l6-1M158 110l6-2M194 112l6-2"
              stroke="#d8d0b2"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              className="steam"
              d="M166 50q-7-9 0-18t0-18M188 48q-7-9 0-18t0-18"
              stroke="#fff"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
              opacity=".8"
            />
          </g>
        </g>
        <g className="portion" {...on("breakfast")} style={{ transformOrigin: "118px 128px" }}>
          <ellipse className="ghost" cx="118" cy="126" rx="33" ry="20" />
          <g className="food">
            <path
              d="M86 128c-4-12 10-12 14-19s25-10 31 0 24 8 22 20-19 17-32 17-31-6-35-18Z"
              fill="#fffef8"
            />
            <path
              d="M86 128c4 12 22 18 35 18s31-5 32-17c1 9-10 22-32 22-19 0-37-10-35-23Z"
              fill="#dfe3da"
            />
            <ellipse cx="118" cy="125" rx="13" ry="10" fill="#f6b01e" />
            <path
              d="M110 122q3-5 9-5"
              stroke="#fff"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity=".8"
            />
          </g>
        </g>
        <g className="portion" {...on("dinner")} style={{ transformOrigin: "222px 134px" }}>
          <ellipse className="ghost" cx="222" cy="134" rx="32" ry="19" />
          <g className="food">
            <path
              d="M196 132c-8-12 4-22 13-16 1-11 17-12 20-3 10-5 20 4 15 13 10 6 3 18-8 16-6 8-20 8-24 1-9 3-17-3-16-11Z"
              fill="#3f9a4d"
            />
            <path
              d="M205 128q6-7 12-2M224 122q7-3 11 3M214 137q7 3 12-2"
              stroke="#a7dd8f"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
            <path d="M200 146l24-9 15 7-24 10Z" fill="#f2d79b" />
            <path d="M200 146l15 8v8l-15-8Z" fill="#b98439" />
            <path d="M215 154l24-10v8l-24 10Z" fill="#d3a254" />
          </g>
        </g>
        <g className="portion" {...on("snack")} style={{ transformOrigin: "166px 152px" }}>
          <path
            className="ghost"
            d="M134 146c14 22 48 24 66 4 4-4 0-8-5-6-18 8-38 6-50-6-5-5-14 1-11 8Z"
          />
          <g className="food">
            <path
              d="M133 143c12 26 50 30 69 6 4-5-1-10-6-7-18 9-38 6-50-8-5-6-16 0-13 9Z"
              fill="#f7cf3b"
            />
            <path
              d="M138 146c14 18 42 21 60 3"
              stroke="#d9a51c"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
            <path d="M133 143c-2-6 2-11 7-12l3 5Z" fill="#6f5020" />
          </g>
        </g>
      </svg>
    </Ambient>
  );
}

/** Gelas yang terisi mengikuti air yang sudah dicatat. */
export function WaterGlass({ ratio, className }: { ratio: number; className?: string }) {
  const id = useId();
  const level = Math.min(1, Math.max(0, ratio));
  return (
    <Ambient className={cx("glass", className)}>
      <svg viewBox="0 0 110 140" className="h-full w-full overflow-visible">
        <defs>
          <clipPath id={id}>
            <path d="M15 14H95L86 122C85.5 127 82 130 77 130H33C28 130 24.5 127 24 122Z" />
          </clipPath>
          <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7db4ff" />
            <stop offset="1" stopColor="#2f66cf" />
          </linearGradient>
        </defs>
        <ellipse cx="56" cy="133" rx="38" ry="5" fill="#0b2347" opacity=".14" />
        <path
          d="M15 14H95L86 122C85.5 127 82 130 77 130H33C28 130 24.5 127 24 122Z"
          fill="var(--c-water)"
          opacity=".1"
        />
        <g clipPath={`url(#${id})`}>
          <g
            className="water"
            style={{ transform: `translateY(${(118 - level * 100).toFixed(1)}px)` }}
          >
            <path
              className="wave wave-back"
              d="M-120 12Q-105 4-90 12T-60 12-30 12 0 12 30 12 60 12 90 12 120 12 150 12 180 12V150H-120Z"
              fill="#a9cdff"
              opacity=".7"
            />
            <path
              className="wave"
              d="M-120 16Q-105 9-90 16T-60 16-30 16 0 16 30 16 60 16 90 16 120 16 150 16 180 16V150H-120Z"
              fill={`url(#${id}w)`}
            />
          </g>
          {level > 0.12 &&
            [38, 58, 72].map((x, i) => (
              <circle
                key={x}
                className="bubble"
                cx={x}
                cy="122"
                r={[2.6, 1.8, 2.2][i]}
                style={
                  {
                    animationDelay: `${i * -1.7}s`,
                    "--rise": `${-level * 88}px`,
                  } as React.CSSProperties
                }
              />
            ))}
        </g>
        <path
          d="M15 14H95L86 122C85.5 127 82 130 77 130H33C28 130 24.5 127 24 122Z"
          fill="none"
          stroke="var(--c-water)"
          strokeOpacity=".5"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M27 26L33 108" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".6" />
      </svg>
    </Ambient>
  );
}
