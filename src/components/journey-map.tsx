import { useState } from "react";
import { Link } from "react-router";
import { formatLong } from "@/lib/dates";
import { liters, num } from "@/lib/format";
import { useJourney } from "@/lib/journey";
import { dateOfDay, PHASES } from "@/lib/program";
import { cx } from "./ui";

export const heat = (ratio: number) =>
  `var(--h-${ratio <= 0 ? 0 : ratio < 0.4 ? 1 : ratio < 0.65 ? 2 : ratio < 0.9 ? 3 : 4})`;

export const HeatLegend = () => (
  <p className="flex items-center gap-1.5 text-xs text-muted" aria-hidden>
    Sedikit
    {[0, 1, 2, 3, 4].map((i) => (
      <span key={i} className="size-3 rounded-[4px]" style={{ background: `var(--h-${i})` }} />
    ))}
    Lengkap
  </p>
);

/** Kalender 90 hari: tiap kotak satu hari, makin pekat makin banyak kebiasaan yang terlaksana. */
export function JourneyMap() {
  const j = useJourney();
  const [selected, setSelected] = useState<number | null>(null);
  const day = Math.min(selected ?? j.day, 90);
  const date = dateOfDay(j.profile.start_date, day);
  const data = j.dayOf(date);
  const done = data.sessions.find((s) => s.status === "completed");
  const stopped = data.sessions.find((s) => s.status === "stopped");
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {PHASES.map((p) => (
          <div key={p.id}>
            <p className="mb-1.5 flex justify-between text-[13px]">
              <span className={p.id === j.phase.id ? "font-bold" : "text-muted"}>
                Fase {p.id} · {p.name}
              </span>
              <span className="text-muted">
                {p.from}–{p.to}
              </span>
            </p>
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: 30 }, (_, i) => p.from + i).map((n) => {
                const d = dateOfDay(j.profile.start_date, n);
                const future = d > j.today;
                const pct = future ? 0 : Math.round(j.ratioOf(d) * 100);
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={future}
                    aria-pressed={n === day}
                    aria-label={`Hari ${n}, ${formatLong(d)}${future ? ", belum tiba" : `, ${pct}% kebiasaan`}`}
                    onClick={() => setSelected(n)}
                    style={
                      future
                        ? undefined
                        : { background: heat(j.ratioOf(d)), animationDelay: `${n * 9}ms` }
                    }
                    className={cx(
                      "press aspect-square rounded-lg disabled:cursor-default",
                      future ? "border border-dashed" : "check-pop [animation-fill-mode:backwards]",
                      n === day && "ring-2 ring-ink ring-offset-2 ring-offset-card",
                    )}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t pt-3">
        <div className="text-sm" aria-live="polite">
          <p className="font-bold">
            Hari {day} · {formatLong(date)}
          </p>
          <p className="text-muted">
            {Math.round(j.ratioOf(date) * 100)}% kebiasaan · {num(data.kcal)} kkal ·{" "}
            {num(data.protein)} g protein · {liters(data.water)} L air ·{" "}
            {done?.plan_name ?? (stopped ? "Istirahat" : "Tanpa latihan")}
          </p>
          <Link
            to={`/habits?date=${date}`}
            className="inline-flex min-h-11 items-center font-semibold text-brand-ink"
          >
            Buka catatan hari itu
          </Link>
        </div>
        <HeatLegend />
      </div>
    </div>
  );
}
