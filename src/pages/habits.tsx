import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { WeekStalks } from "@/components/art/growth";
import { HabitList } from "@/components/habit-list";
import { heat, HeatLegend } from "@/components/journey-map";
import { Card, cx, DateNav, IconButton, PageHeader, Progress } from "@/components/ui";
import { useDateParam } from "@/hooks/use-date-param";
import {
  addDays,
  dateRange,
  formatLong,
  formatMonth,
  maxDate,
  WEEKDAYS_SHORT,
  weekday,
} from "@/lib/dates";
import { HABITS, streak } from "@/lib/habits";
import { useJourney } from "@/lib/journey";

const firstOfMonth = (iso: string) => `${iso.slice(0, 8)}01`;

export default function HabitsPage() {
  const j = useJourney();
  const navigate = useNavigate();
  const start = j.profile.start_date;
  const [raw, setDate] = useDateParam(j.today);
  const date = maxDate(raw, start);
  const [month, setMonth] = useState(firstOfMonth(date));
  const nextMonth = firstOfMonth(addDays(month, 32));
  const days = dateRange(month, addDays(nextMonth, -1));
  const range = dateRange(maxDate(start, addDays(j.today, -29)), j.today);
  const s = streak(
    dateRange(start, j.today).map((d) => ({ date: d, ratio: j.ratioOf(d) })),
    j.today,
  );
  const lastWeek = dateRange(addDays(j.today, -6), j.today).map((d) => ({
    label: WEEKDAYS_SHORT[weekday(d) - 1],
    ratio: d < start ? null : j.ratioOf(d),
    today: d === j.today,
  }));
  const change = (d: string) => {
    const next = maxDate(d, start);
    setDate(next);
    setMonth(firstOfMonth(next));
  };
  return (
    <div>
      <PageHeader
        title="Kebiasaan"
        art={<WeekStalks days={lastWeek} className="hero-stalks w-48 sm:w-80" />}
        subtitle={`Streak ${s.current} hari, terbaik ${s.best} hari`}
        back={() => void navigate("/")}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2">
        <div>
          <DateNav date={date} today={j.today} onChange={change} />
          <Card
            title="Checklist"
            action={<span className="font-bold">{Math.round(j.ratioOf(date) * 100)}%</span>}
          >
            <HabitList date={date} single />
            <p className="mt-3 border-t pt-3 text-[13px] text-muted">
              Makan, protein, air, dan olahraga tercentang otomatis dari catatan Anda. Centang
              manual juga bisa.{" "}
              <Link to={`/nutrition?date=${date}`} className="font-semibold text-brand-ink">
                Buka catatan makan
              </Link>
            </p>
          </Card>
        </div>
        <div className="space-y-4">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <IconButton
                label="Bulan sebelumnya"
                disabled={month <= start}
                onClick={() => setMonth(firstOfMonth(addDays(month, -1)))}
              >
                <ChevronLeft className="size-5" />
              </IconButton>
              <h2 className="font-bold">{formatMonth(month)}</h2>
              <IconButton
                label="Bulan berikutnya"
                disabled={nextMonth > j.today}
                onClick={() => setMonth(nextMonth)}
              >
                <ChevronRight className="size-5" />
              </IconButton>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {WEEKDAYS_SHORT.map((d) => (
                <span key={d} className="text-xs text-muted">
                  {d}
                </span>
              ))}
              {days.map((d, i) => {
                const off = d < start || d > j.today;
                const ratio = off ? 0 : j.ratioOf(d);
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={off}
                    aria-pressed={d === date}
                    aria-label={`${formatLong(d)}${off ? "" : `, ${Math.round(ratio * 100)}% kebiasaan`}`}
                    onClick={() => change(d)}
                    style={{
                      gridColumnStart: i === 0 ? weekday(d) : undefined,
                      background: off ? undefined : heat(ratio),
                    }}
                    className={cx(
                      "press aspect-square rounded-xl text-sm font-semibold disabled:cursor-default disabled:text-muted/60",
                      !off && (ratio >= 0.65 ? "text-white dark:text-[#06130e]" : "text-ink"),
                      d === date && "ring-2 ring-ink ring-offset-2 ring-offset-card",
                    )}
                  >
                    {Number(d.slice(8))}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex justify-end">
              <HeatLegend />
            </div>
          </Card>
          <Card title={`${range.length} hari terakhir`}>
            <ul className="space-y-3">
              {HABITS.map((h) => {
                const states = range
                  .map((d) => j.habitsOf(d).find((x) => x.key === h.key)!)
                  .filter((x) => x.applicable);
                const done = states.filter((x) => x.done).length;
                return (
                  <li key={h.key}>
                    <p className="mb-1 flex justify-between text-sm">
                      <span>{h.label}</span>
                      <span className="text-muted tabular-nums">
                        {done} dari {states.length} hari
                      </span>
                    </p>
                    <Progress value={states.length ? done / states.length : 0} label={h.label} />
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
