import {
  animate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import * as m from "motion/react-m";
import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Ambient } from "@/components/motion";
import { cx } from "@/components/ui";
import { DUR, EASE_IN_OUT, SOFT_SPRING } from "@/lib/motion";
import { TALL, WIDE, type Terrain, type Tuft } from "./terrain";

export type Sky = "pagi" | "siang" | "sore" | "malam";
export const skyAt = (hour: number): Sky =>
  hour < 5 || hour >= 19 ? "malam" : hour < 10 ? "pagi" : hour < 15 ? "siang" : "sore";

/** Rumpun padi: bibit → hijau → menguning. Ditentukan jarak pejalan dari rumpun itu. */
const stageOf = (tuft: Tuft, day: number) =>
  day >= 90 || tuft.at < day - 7 ? 2 : tuft.at < day + 14 ? 1 : 0;
const SCALE = [0.55, 0.9, 1.05];

export const Rice = memo(function Rice({ tuft, stage }: { tuft: Tuft; stage: number }) {
  const s = (tuft.size / 20) * SCALE[stage];
  return (
    <g
      data-stage={stage}
      className="rice"
      style={{
        transform: `translate(${tuft.x}px, ${tuft.y}px) rotate(${tuft.lean}deg) scale(${s})`,
      }}
    >
      <path d="M0 0C-1-6-5-11-11-12M0 0C-1-8-3-15-7-19M0 0C0-9 1-16 2-22M0 0C1-8 4-14 9-18M0 0C2-6 6-10 12-11" />
      <path className="grain" d="M-7-19q-5-1-7 5M2-22q6-1 8 6M9-18q5 0 6 6" />
    </g>
  );
});

const Palm = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} className="palm">
    <path d="M0 2C3-14 2-30 7-46" fill="none" strokeWidth="3.2" strokeLinecap="round" />
    <path
      stroke="none"
      d="M7-46C-2-54-13-52-18-43-10-48-2-48 7-46ZM7-46C2-57-8-63-17-60-8-58 0-54 7-46ZM7-46C10-57 19-62 28-58 19-57 12-53 7-46ZM7-46C16-52 27-49 31-39 24-45 15-47 7-46ZM7-46C1-43-5-37-5-29-1-36 3-41 7-46ZM7-46C14-44 20-37 20-29 16-36 11-41 7-46Z"
    />
  </g>
);

/** Saung di ujung jalan: tempat beristirahat setelah hari ke-90. */
const Saung = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-17 0V-22M17 0V-22M-11 0V-20M11 0V-20" stroke="var(--t-wood)" strokeWidth="3" />
    <path d="M-21-9H21V-5H-21Z" fill="var(--t-wood)" />
    <path d="M-15-22H15V-9H-15Z" fill="var(--t-wood)" opacity=".45" />
    <path d="M-28-20C-16-25-7-34 0-43 7-34 16-25 28-20 18-18-18-18-28-20Z" fill="var(--t-thatch)" />
    <path
      d="M0-43C-6-34-13-26-20-21M0-43C-2-34-5-26-7-20M0-43C3-34 6-26 8-20M0-43C7-34 14-26 21-21"
      stroke="var(--t-wood)"
      strokeWidth="1"
      opacity=".45"
      fill="none"
    />
  </g>
);

const Flag = ({
  x,
  y,
  label,
  reached,
}: {
  x: number;
  y: number;
  label: number;
  reached: boolean;
}) => (
  <g transform={`translate(${x} ${y})`} className="flag" data-reached={reached || undefined}>
    <path d="M0 1V-30" stroke="var(--t-wood)" strokeWidth="2.2" strokeLinecap="round" />
    <g className="flag-cloth">
      <path d="M1-30C9-33 15-26 24-29V-15C15-12 9-19 1-16Z" />
      <text x="12.5" y="-18.4" textAnchor="middle" fontSize="9.5" fontWeight="800">
        {label}
      </text>
    </g>
  </g>
);

/** Pejalan bercaping. Titik asal (0,0) ada di telapak kaki. */
const Walker = ({ moving }: { moving: boolean }) => (
  <g className={cx("walker", moving && "walking")}>
    <ellipse cx="0" cy="0" rx="9" ry="2.6" fill="#06231a" opacity=".3" />
    <g className="walker-body">
      <path className="leg leg-far" d="M0-13V-1" stroke="#1d3b53" />
      <path className="leg leg-near" d="M0-13V-1" stroke="#274f6e" />
      <path className="arm arm-far" d="M0-24L-3-15" stroke="#96603f" />
      <path d="M0-24V-14" stroke="#f4f1e6" strokeWidth="8.5" strokeLinecap="round" />
      <path
        d="M-4.6-24H-8V-15H-4.6Z"
        fill="#d9602b"
        stroke="#d9602b"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path className="arm arm-near" d="M0-24L4-16" stroke="#b97a56" />
      <circle cx=".6" cy="-32" r="4.6" fill="#b97a56" />
      <path
        d="M-10.5-33C-5-35-2-39 .6-42.5 3.2-39 6-35 11.5-33 5-31.4-4-31.4-10.5-33Z"
        fill="#f0c75a"
      />
      <path d="M.6-42.5C-1-38-4-34.4-10.5-33-6-32-3-31.8 .6-31.8Z" fill="#c99632" opacity=".55" />
    </g>
  </g>
);

const Land = memo(function Land({
  terrain: t,
  day,
  moving,
  place,
}: {
  terrain: Terrain;
  day: number;
  moving: boolean;
  place: React.RefObject<SVGGElement | null>;
}) {
  const wide = t.w > 600;
  const walkerScale = wide ? 0.98 : 1.05;
  const [ex, ey] = t.at(90);
  return (
    <svg
      viewBox={`0 0 ${t.w} ${t.h}`}
      className="absolute inset-x-0 bottom-0 block w-full overflow-visible"
      style={{ "--rows": t.bands.length } as CSSProperties}
    >
      {(wide ? [0.03, 0.4, 0.445, 0.7, 0.985] : [0.05, 0.42, 0.66]).map((u, i) => (
        <Palm key={u} x={u * t.w} y={t.ridge(u) + 3} s={(wide ? 0.95 : 0.85) - (i % 3) * 0.16} />
      ))}
      {t.bands.map((b, k) => (
        <g key={k} style={{ "--k": k } as CSSProperties}>
          <path d={b.wall} className="terrace-wall" />
          <path d={b.surface} className="terrace-top" />
          <path d={b.edge} className="terrace-edge" />
        </g>
      ))}
      {t.stones.map(([x, y], i) => {
        const near = 1 - i / 89;
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx={(wide ? 3.2 : 1.9) + near * 2.6}
            ry={(wide ? 1.5 : 1) + near * 1.2}
            className="stone"
            data-passed={i + 1 <= day || undefined}
          />
        );
      })}
      {t.tufts.map((row, k) => (
        <g key={k}>
          {row.map((tuft) => (
            <Rice key={`${tuft.x}-${tuft.y}`} tuft={tuft} stage={stageOf(tuft, day)} />
          ))}
        </g>
      ))}
      <Saung x={Math.min(ex + (wide ? 34 : 22), t.w - 26)} y={ey + 1} s={wide ? 1.05 : 0.85} />
      {[30, 60].map((d) => {
        const [x, y] = t.at(d);
        return <Flag key={d} x={x + 7} y={y - 3} label={d} reached={day >= d} />;
      })}
      <g ref={place}>
        <circle r="13" cy="-1" className="here" />
        <g transform={`scale(${walkerScale})`}>
          <Walker moving={moving} />
        </g>
      </g>
    </svg>
  );
});

const Cloud = ({ className }: { className: string }) => (
  <svg viewBox="0 0 160 56" className={cx("cloud absolute", className)}>
    <path d="M22 50C8 50 4 38 14 32 12 20 28 14 38 22 44 4 72 0 80 18 92 8 112 14 112 28 128 24 146 32 142 44 140 50 132 50 126 50Z" />
  </svg>
);

/** Kuntul, burung putih yang biasa turun ke sawah. */
const Birds = () => (
  <div className="birds absolute top-[24%] left-0">
    {[0, 1, 2].map((i) => (
      <svg
        key={i}
        viewBox="-12 -8 24 16"
        className="absolute w-4 overflow-visible"
        style={{ left: i * 17, top: [6, 0, 9][i] }}
      >
        <path
          className="wing"
          style={{ animationDelay: `${i * -0.23}s` }}
          d="M-11-3C-6-6-2-3 0 1 2-3 6-6 11-3"
        />
      </svg>
    ))}
  </div>
);

/** Daun padi di latar depan: memberi kesan mengintip dari tepi sawah. */
const LEAVES = [
  { d: "M30 170C28 120 16 78-14 52 24 66 42 116 42 170Z", tone: 2, delay: -8 },
  { d: "M40 170C40 104 34 58 8 12 46 50 56 110 54 170Z", tone: 0, delay: -5.4 },
  { d: "M52 170C52 116 66 76 104 58 76 86 66 126 66 170Z", tone: 2, delay: -4.6 },
  { d: "M46 170C48 108 54 62 78 24 70 70 62 118 60 170Z", tone: 1, delay: -6.6 },
  { d: "M34 170C26 142 8 126-20 122 14 116 42 136 48 170Z", tone: 1, delay: -7.2 },
];
const Foreground = ({ side }: { side: "left" | "right" }) => (
  <svg
    viewBox="0 0 120 170"
    className={cx(
      "absolute -bottom-4 h-[40%] max-h-44 overflow-visible",
      side === "left" ? "-left-6" : "-right-6 -scale-x-100",
    )}
  >
    {LEAVES.map((leaf) => (
      <path
        key={leaf.d}
        d={leaf.d}
        className="blade"
        style={{ fill: `var(--t-leaf-${leaf.tone})`, animationDelay: `${leaf.delay}s` }}
      />
    ))}
  </svg>
);

let firstWalk = true;

/** Pemandangan utama. Posisi pejalan dan warna padi selalu mengikuti hari program yang sebenarnya. */
export function TerraceScene({
  day,
  from,
  sky = skyAt(new Date().getHours()),
  layout = "auto",
  duration,
  lift = 0,
  className,
  children,
}: {
  day: number;
  /** Hari awal animasi berjalan. Bawaan: seluruh jalan saat pertama dibuka, lalu beberapa hari terakhir saja. */
  from?: number;
  sky?: Sky;
  layout?: "auto" | "wide" | "tall";
  duration?: number;
  /** Tinggi tanah tambahan di bawah, untuk kartu yang menumpang di atas pemandangan. */
  lift?: number;
  className?: string;
  children?: ReactNode;
}) {
  const still = useReducedMotion();
  const goal = Math.min(90, Math.max(1, day));
  const [begin] = useState(() => from ?? (firstWalk ? 1 : Math.max(1, goal - 6)));
  const [shown, setShown] = useState(still ? goal : begin);
  const [moving, setMoving] = useState(false);
  const last = useRef(still ? goal : begin);
  const box = useRef<HTMLDivElement>(null);
  const place = useRef<SVGGElement>(null);
  const [wide, setWide] = useState(layout === "wide");

  useEffect(() => {
    if (layout !== "auto") return setWide(layout === "wide");
    const watch = new ResizeObserver(([e]) => setWide(e.contentRect.width >= 640));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, [layout]);
  const terrain = wide ? WIDE : TALL;

  useEffect(() => {
    const put = (d: number) => {
      const [x, y] = terrain.at(d);
      place.current?.setAttribute("transform", `translate(${x} ${y})`);
      last.current = d;
      setShown(Math.round(d));
    };
    if (still || last.current === goal) return put(goal);
    firstWalk = false;
    put(last.current);
    const run = animate(last.current, goal, {
      duration: duration ?? DUR.walk,
      delay: 0.35,
      ease: EASE_IN_OUT,
      onPlay: () => setMoving(true),
      onUpdate: put,
      onComplete: () => setMoving(false),
    });
    return () => run.stop();
  }, [goal, terrain, still, duration]);

  // Paralaks: lapisan jauh bergerak lebih lambat daripada lapisan dekat.
  const { scrollY } = useScroll();
  const px = useSpring(useMotionValue(0), SOFT_SPRING);
  const far = useTransform(scrollY, [0, 500], [0, 90]);
  const mid = useTransform(scrollY, [0, 500], [0, 45]);
  const farX = useTransform(px, (v) => v * -7);
  const nearX = useTransform(px, (v) => v * 14);

  return (
    <div
      ref={box}
      data-sky={sky}
      className={cx("scene relative isolate overflow-hidden", className)}
      onPointerMove={(e) => {
        if (still || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        px.set(((e.clientX - r.left) / r.width) * 2 - 1);
      }}
      onPointerLeave={() => px.set(0)}
    >
      <Ambient className="absolute inset-0 -z-10">
        <div className="sky-a absolute inset-0" />
        <div className="sky-b absolute inset-0" />
        <div className="stars absolute inset-x-0 top-0 h-1/2" />
        <m.div className="absolute inset-0" style={{ y: far, x: farX }}>
          <div className="orb absolute" />
          <Cloud className="top-[7%] left-[46%] w-32 max-sm:top-[21%] max-sm:left-[56%] max-sm:w-24" />
          <Cloud className="top-[27%] left-[8%] w-20 [animation-delay:-14s]" />
          <Cloud className="top-[17%] left-[78%] w-24 [animation-delay:-27s]" />
        </m.div>
        <m.div className="absolute inset-x-0 bottom-0" style={{ y: mid, x: farX, height: "100%" }}>
          <svg
            viewBox="0 0 1000 340"
            preserveAspectRatio="none"
            className={cx(
              "absolute inset-x-[-3%] w-[106%] overflow-visible",
              layout === "tall" ? "bottom-[30%] h-[44%]" : "bottom-[14%] h-[70%]",
            )}
          >
            <path
              className="peak-far"
              d="M0 230C120 200 190 190 270 128 300 104 322 74 338 66 348 62 356 64 364 68 384 80 402 112 440 142 520 200 600 176 690 150 790 122 880 170 1000 140V340H0Z"
            />
            <path
              className="peak-shade"
              d="M348 63C356 63 362 66 368 72 384 84 402 112 440 142 520 200 600 176 690 150V340H400C392 250 366 150 348 63Z"
            />
            <path
              className="peak-near"
              d="M0 262C90 236 170 250 260 226 360 200 420 244 520 232 640 216 720 178 820 192 900 202 950 214 1000 200V340H0Z"
            />
          </svg>
          <div className="mist absolute inset-x-[-20%] bottom-[34%] h-[26%]" />
        </m.div>
        <Birds />
        <div className="absolute inset-0" style={{ bottom: lift }}>
          <Land terrain={terrain} day={shown} moving={moving} place={place} />
        </div>
        {lift > 0 && (
          <div className="terrace-base absolute inset-x-0 bottom-0" style={{ height: lift + 1 }} />
        )}
        <div className="cloud-shadow absolute bottom-0 left-0 h-[46%] w-[38%]" />
        <m.div className="absolute inset-0" style={{ x: nearX }}>
          <Foreground side="right" />
          {wide && <Foreground side="left" />}
        </m.div>
      </Ambient>
      {children}
    </div>
  );
}
