import { Ambient } from "@/components/motion";
import { cx } from "@/components/ui";

const FROM = 4 * 60;
const TO = 24 * 60;
const minutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
/** Jam 04.00–24.00 dipetakan ke lengkung matahari. */
const place = (min: number) => {
  const t = Math.min(1, Math.max(0, (min - FROM) / (TO - FROM)));
  const a = Math.PI * (1 - t);
  return { x: 200 + Math.cos(a) * 168, y: 172 - Math.sin(a) * 128 };
};

/** Semua pengingat aktif hari ini di sepanjang lengkung hari, dengan matahari di jam sekarang. */
export function DayArc({
  now,
  items,
  className,
}: {
  now: number;
  items: { time: string; label: string }[];
  className?: string;
}) {
  const sun = place(now);
  const night = now >= 18 * 60 || now < 5 * 60;
  return (
    <div
      className={cx("day-arc relative overflow-hidden", className)}
      data-night={night || undefined}
    >
      <Ambient>
        <svg viewBox="0 0 400 212" className="block w-full">
          <path
            d="M32 172A168 128 0 0 1 368 172"
            fill="none"
            stroke="var(--arc)"
            strokeWidth="2.5"
            strokeDasharray="2 8"
            strokeLinecap="round"
          />
          <g className="arc-sun">
            <circle
              cx={sun.x}
              cy={sun.y}
              r="30"
              fill={night ? "#f3ecd2" : "#ffd56b"}
              opacity=".22"
              className="glow"
            />
            <circle cx={sun.x} cy={sun.y} r="17" fill={night ? "#f3ecd2" : "#ffc94d"} />
            {night && <circle cx={sun.x + 7} cy={sun.y - 5} r="14" fill="var(--arc-sky)" />}
          </g>
          {items.map((i, n) => {
            const p = place(minutes(i.time));
            const past = minutes(i.time) < now;
            return (
              <g
                key={`${i.label}${i.time}`}
                className="arc-dot"
                style={{ animationDelay: `${0.3 + n * 0.09}s` }}
              >
                <circle cx={p.x} cy={p.y} r="9" fill="var(--card)" />
                <circle cx={p.x} cy={p.y} r="5.4" fill={past ? "var(--muted)" : "var(--brand)"} />
              </g>
            );
          })}
          <path
            d="M0 176C70 158 130 190 210 174 280 160 340 178 400 166V212H0Z"
            fill="var(--t-1)"
          />
          <path
            d="M0 192C90 178 160 206 250 190 320 178 360 194 400 186V212H0Z"
            fill="var(--t-2)"
          />
        </svg>
      </Ambient>
    </div>
  );
}
