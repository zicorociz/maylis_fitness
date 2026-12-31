import { Ambient } from "@/components/motion";
import { cx } from "@/components/ui";

type Part = "arm_cm" | "chest_cm" | "waist_cm" | "thigh_cm" | "calf_cm";
const BANDS: Record<Part, { cx: number; cy: number; rx: number; ry: number; turn?: number }> = {
  arm_cm: { cx: 60.5, cy: 92, rx: 12, ry: 4.4, turn: 14 },
  chest_cm: { cx: 100, cy: 88, rx: 27, ry: 6 },
  waist_cm: { cx: 100, cy: 124, rx: 21.5, ry: 5.2 },
  thigh_cm: { cx: 88, cy: 176, rx: 13, ry: 4.6 },
  calf_cm: { cx: 87, cy: 226, rx: 9.6, ry: 3.8 },
};

/** Menunjukkan letak pita ukur untuk bagian tubuh yang sedang dipilih. */
export function BodyMap({
  part,
  color,
  className,
}: {
  part: Part;
  color: string;
  className?: string;
}) {
  const b = BANDS[part];
  return (
    <Ambient className={cx("figure body-map", className)}>
      <svg viewBox="20 6 160 268" className="h-full w-full overflow-visible">
        <ellipse cx="100" cy="266" rx="54" ry="6" className="figure-shadow" />
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path className="skin" strokeWidth="15" d="M71 76L57 112 50 146M129 76L143 112 150 146" />
          <path
            className="skin"
            strokeWidth="17"
            d="M88 158L87 206 86 252M112 158L113 206 114 252"
          />
          <path className="shoe" strokeWidth="11" d="M84 258H78M116 258H122" />
          <path className="skin" strokeWidth="13" d="M100 40V64" />
        </g>
        <path
          d="M66 74C74 64 126 64 134 74L125 112C122 122 124 134 128 148H72C76 134 78 122 75 112Z"
          fill="var(--shirt)"
        />
        <path
          d="M71 71L62 96M129 71L138 96"
          stroke="var(--shirt-near)"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path d="M72 144H128L126 192H104L100 166 96 192H74Z" fill="var(--shorts)" />
        <circle cx="100" cy="30" r="16" className="hair" />
        <circle cx="100" cy="13" r="7" className="hair" />
        <ellipse cx="100" cy="34" rx="11.5" ry="13" className="face" />
        <path d="M87 31C89 18 111 18 113 31 106 25 94 25 87 31Z" className="hair" />
        <g key={part} className="tape" style={{ transformOrigin: `${b.cx}px ${b.cy}px` }}>
          <g transform={b.turn ? `rotate(${b.turn} ${b.cx} ${b.cy})` : undefined}>
            <ellipse
              {...{ cx: b.cx, cy: b.cy, rx: b.rx, ry: b.ry }}
              fill="none"
              stroke="#fff"
              strokeWidth="7"
            />
            <ellipse
              {...{ cx: b.cx, cy: b.cy, rx: b.rx, ry: b.ry }}
              fill="none"
              stroke={color}
              strokeWidth="4.4"
            />
            <ellipse
              {...{ cx: b.cx, cy: b.cy, rx: b.rx, ry: b.ry }}
              className="tape-marks"
              fill="none"
              stroke="#fff"
              strokeWidth="4.4"
              strokeDasharray="1.4 5"
            />
          </g>
        </g>
      </svg>
    </Ambient>
  );
}

/** Contoh sudut berdiri untuk bingkai foto yang masih kosong. */
export const PoseGuide = ({ pose, className }: { pose: string; className?: string }) => (
  <svg viewBox="0 0 80 150" className={className} aria-hidden fill="currentColor">
    <circle cx={pose === "side" ? 41 : 40} cy="18" r="11" />
    {pose === "side" ? (
      <>
        <path d="M54 19l5 3-5 3Z" />
        <path d="M32 34C40 29 50 32 50 44L48 80 49 112 50 138H58V144H38L38 112 32 82C28 64 27 42 32 34Z" />
      </>
    ) : (
      <path d="M26 34C32 30 48 30 54 34 60 37 63 52 66 82H59L53 54 54 84 52 144H42L40 96 38 144H28L26 84 27 54 21 82H14C17 52 20 37 26 34Z" />
    )}
    {pose === "back" && <path d="M34 20h12v14H34Z" />}
  </svg>
);
