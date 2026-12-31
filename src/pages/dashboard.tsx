import { ChevronRight, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { AdviceCard } from "@/components/advice-card";
import { Figure } from "@/components/art/figure";
import { FoodIcon } from "@/components/art/food-icon";
import { WeekStalks } from "@/components/art/growth";
import { TerraceScene } from "@/components/art/terrace-scene";
import { HabitList } from "@/components/habit-list";
import { JourneyMap } from "@/components/journey-map";
import { WeightSheet } from "@/components/log-sheets";
import { MetricCharts } from "@/components/metric-charts";
import { CountUp, Stagger, StaggerItem } from "@/components/motion";
import { Button, Card, cx, Progress } from "@/components/ui";
import { useAddWater, usePlans } from "@/lib/api";
import { weightProgress } from "@/lib/body";
import {
  addDays,
  dateRange,
  formatFull,
  formatLong,
  startOfWeek,
  weekday,
  WEEKDAYS_SHORT,
} from "@/lib/dates";
import { kg, liters, num, dec, signed } from "@/lib/format";
import { streak, weekConsistency } from "@/lib/habits";
import { useJourney } from "@/lib/journey";
import { PROGRAM_DAYS } from "@/lib/program";

function Tile({
  art,
  label,
  value,
  detail,
  ratio,
  color,
  to,
  action,
  fill,
}: {
  art?: ReactNode;
  label: string;
  value: ReactNode;
  detail: string;
  ratio?: number;
  color: string;
  to: string;
  action?: ReactNode;
  /** Petak terisi dari bawah seperti gelas, 0–1. */
  fill?: number;
}) {
  return (
    <StaggerItem className="lift relative isolate flex flex-col overflow-hidden rounded-3xl border border-line/60 bg-card p-4 shadow-e1">
      {fill !== undefined && <TileWater ratio={fill} />}
      <Link to={to} className="block flex-1">
        <span className="flex min-h-10 items-start justify-between text-sm font-semibold text-muted">
          {label}
          {art}
        </span>
        <span className="mt-1.5 block text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl">
          {value}
        </span>
        <span className="mt-0.5 block text-[13px] text-muted">{detail}</span>
      </Link>
      {ratio !== undefined && (
        <Progress value={ratio} label={label} color={color} className="mt-3" />
      )}
      {action}
    </StaggerItem>
  );
}

const TileWater = ({ ratio }: { ratio: number }) => (
  <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
    <div
      className="tile-water absolute inset-x-0 bottom-0"
      style={{ height: `${Math.round(Math.min(1, ratio) * 84)}%` }}
    >
      <svg
        viewBox="0 0 240 20"
        preserveAspectRatio="none"
        className="absolute bottom-[calc(100%-1px)] left-0 h-3.5 w-[200%]"
      >
        <path
          className="tile-wave"
          d="M-60 10Q-45 0-30 10T0 10 30 10 60 10 90 10 120 10 150 10 180 10 210 10 240 10 270 10V22H-60Z"
        />
      </svg>
    </div>
  </div>
);

/** Seikat padi: tanda minggu atau program selesai. */
const HarvestArt = () => (
  <svg viewBox="0 0 90 90" aria-hidden className="absolute -bottom-2 left-2 h-24">
    <g className="stalk" stroke="#8a6a1c" strokeWidth="2.6" strokeLinecap="round" fill="none">
      <path d="M45 86C42 60 34 40 20 24M45 86C44 58 42 36 40 14M45 86C48 58 54 36 66 20M45 86C50 64 62 46 78 38" />
      <g fill="#e8b13a" stroke="none">
        {[
          [20, 24, -30],
          [40, 14, -6],
          [66, 20, 26],
          [78, 38, 48],
        ].map(([x, y, a]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
            {[0, 1, 2, 3].map((n) => (
              <g key={n}>
                <ellipse
                  cx="-3.4"
                  cy={n * 6 - 4}
                  rx="3"
                  ry="5"
                  transform={`rotate(24 -3.4 ${n * 6 - 4})`}
                />
                <ellipse
                  cx="3.4"
                  cy={n * 6 - 7}
                  rx="3"
                  ry="5"
                  transform={`rotate(-24 3.4 ${n * 6 - 7})`}
                />
              </g>
            ))}
          </g>
        ))}
      </g>
    </g>
    <path d="M36 60Q45 66 54 60V68Q45 74 36 68Z" fill="#c4532b" />
  </svg>
);

export function DashboardPage() {
  const j = useJourney();
  const p = j.profile;
  const [weighing, setWeighing] = useState(false);
  const water = useAddWater();
  const w = weightProgress(j.latestWeight, p);
  const lastWeighed = j.weights.at(-1);
  const day = j.dayOf(j.today);
  const plan = j.planOf(j.today);
  const session = day.sessions.find((s) => s.plan_code === plan.code) ?? day.sessions[0];
  const ratios = dateRange(p.start_date, j.today).map((date) => ({ date, ratio: j.ratioOf(date) }));
  const s = streak(ratios, j.today);
  const week = weekConsistency(j.ratioOf, j.today, p.start_date);
  const finished = j.day > PROGRAM_DAYS;
  const plans = usePlans();
  const move =
    plan.slot === "rest"
      ? "rest"
      : plan.slot === "walk"
        ? "walk"
        : (plans.data?.find((x) => x.code === plan.code)?.exercises[0]?.slug ?? "squat");
  const monday = startOfWeek(j.today);
  const stalks = WEEKDAYS_SHORT.map((label, i) => {
    const date = addDays(monday, i);
    const outside = date > j.today || date < p.start_date;
    return { label, ratio: outside ? null : j.ratioOf(date), today: date === j.today };
  });
  const reportDay = weekday(j.today) === 7 || weekday(j.today) === 1;

  const workout = session
    ? { completed: "Selesai", in_progress: "Berjalan", stopped: "Istirahat dulu" }[session.status]
    : plan.slot === "rest"
      ? "Hari istirahat"
      : "Belum";

  return (
    <div className="space-y-5">
      <div>
        <TerraceScene
          day={j.day}
          lift={72}
          className="-mx-4 -mt-[max(1.25rem,env(safe-area-inset-top))] h-[25.5rem] sm:-mx-6 lg:mx-0 lg:-mt-2 lg:h-[27rem] lg:rounded-[36px]"
        >
          <header className="scene-text relative flex items-start justify-between gap-3 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 lg:p-8">
            <div>
              <p className="scene-text-soft text-sm font-semibold">{formatLong(j.today)}</p>
              <h1 className="mt-0.5 text-3xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl">
                Halo, {p.display_name}
              </h1>
            </div>
            <Link
              to="/program"
              className="press flex min-h-11 shrink-0 items-center gap-1 rounded-2xl border border-line/40 bg-card/92 py-1.5 pr-2 pl-3.5 text-left text-sm leading-tight font-bold text-brand-ink shadow-e1 backdrop-blur-md"
            >
              <span>
                {finished ? "90 hari selesai" : `Hari ${j.day} dari ${PROGRAM_DAYS}`}
                <span className="block text-[13px] font-medium text-muted">
                  Fase {j.phase.id} · {j.phase.name}
                </span>
              </span>
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          </header>
        </TerraceScene>

        <div className="relative z-10 -mt-20 grid grid-cols-[minmax(0,1fr)] gap-4 lg:mx-6 lg:grid-cols-2">
          <Card tone="high" className="flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-muted">Berat badan terbaru</h2>
                <p className="mt-1 text-6xl font-extrabold tracking-tighter tabular-nums max-[359px]:text-5xl">
                  <CountUp value={j.latestWeight} format={kg} />
                  <span className="ml-1.5 text-lg font-bold tracking-normal text-muted">kg</span>
                </p>
                <p className="mt-1 text-sm">
                  <strong>{signed(w.change)} kg</strong>{" "}
                  <span className="text-muted">dari {kg(p.start_weight_kg)} kg</span>
                </p>
              </div>
              <Button size="sm" onClick={() => setWeighing(true)}>
                <Plus className="size-4" aria-hidden /> Timbang
              </Button>
            </div>
            <div className="mt-6">
              <div className="mb-2 flex justify-between gap-2 text-sm">
                <span>
                  {w.next ? (
                    <>
                      {w.next.label}: <strong>{kg(w.next.kg)} kg</strong>
                    </>
                  ) : (
                    <strong>Semua target tercapai</strong>
                  )}
                </span>
                <strong>{Math.round(w.ratio * 100)}%</strong>
              </div>
              <Progress
                value={w.ratio}
                label="Progres menuju target berat"
                className="h-3"
                color="var(--c-weight)"
              />
              <p className="mt-2 text-[13px] text-muted">
                {w.next ? `${kg(w.remaining)} kg lagi. ` : ""}
                {lastWeighed ? `Terakhir ditimbang ${formatFull(lastWeighed.log_date)}.` : ""}
              </p>
              <ol className="mt-5 hidden grid-cols-3 gap-2 lg:grid">
                {w.targets.map((t) => (
                  <li
                    key={t.label}
                    className={cx(
                      "rounded-2xl px-3 py-2.5",
                      t.reached
                        ? "bg-padi-soft text-padi-ink"
                        : t.kg === w.next?.kg
                          ? "bg-brand-soft text-brand-ink"
                          : "bg-sunken text-muted",
                    )}
                  >
                    <span className="block text-lg leading-tight font-extrabold tabular-nums">
                      {kg(t.kg)}
                    </span>
                    <span className="block text-xs leading-tight">{t.label}</span>
                  </li>
                ))}
              </ol>
            </div>
          </Card>

          <Stagger className="grid grid-cols-2 gap-3 sm:gap-4">
            <Tile
              art={<FoodIcon name="nasi" className="size-10 rounded-xl" />}
              label="Kalori"
              value={
                <>
                  <CountUp value={day.kcal} format={num} /> kkal
                </>
              }
              detail={`Target ${num(p.kcal_min)}–${num(p.kcal_max)}`}
              ratio={day.kcal / p.kcal_min}
              color="var(--c-kcal)"
              to="/nutrition"
            />
            <Tile
              art={<FoodIcon name="telur" className="size-10 rounded-xl" />}
              label="Protein"
              value={
                <>
                  <CountUp value={day.protein} format={dec} /> g
                </>
              }
              detail={`Target ${p.protein_min}–${p.protein_max} g`}
              ratio={day.protein / p.protein_min}
              color="var(--c-protein)"
              to="/nutrition"
            />
            <Tile
              fill={day.water / p.water_target_ml}
              label="Air"
              value={`${liters(day.water)} L`}
              detail={`Target ${liters(p.water_target_ml)} L`}
              color="var(--c-water)"
              to="/nutrition"
              action={
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  busy={water.isPending}
                  onClick={() => water.mutate({ date: j.today, amount: 250 })}
                >
                  + 250 ml
                </Button>
              }
            />
            <Tile
              art={<Figure slug={move} className="-mt-3 -mr-2 w-22" />}
              label="Latihan"
              value={workout}
              detail={session?.plan_name ?? plan.label}
              color="var(--c-weight)"
              to={session ? `/workout/${session.id}` : "/workout"}
              action={
                plan.slot !== "rest" &&
                session?.status !== "completed" &&
                session?.status !== "stopped" ? (
                  <Link
                    to={session ? `/workout/${session.id}` : "/workout"}
                    className="press mt-3 inline-flex min-h-11 items-center justify-center rounded-2xl bg-brand-soft px-3.5 text-sm font-semibold text-brand-ink"
                  >
                    {session ? "Lanjutkan" : "Mulai"}
                  </Link>
                ) : undefined
              }
            />
          </Stagger>
        </div>
      </div>

      {(reportDay || finished) && (
        <Link
          to={finished ? "/program" : "/report"}
          className="lift harvest relative flex min-h-20 items-center gap-3 overflow-hidden rounded-[28px] py-4 pr-4 pl-24 text-[#3a2703] shadow-e1"
        >
          <HarvestArt />
          <span className="flex-1 text-lg leading-snug font-extrabold tracking-tight">
            {finished
              ? "Program 90 hari selesai. Lihat evaluasinya"
              : "Laporan mingguan siap dibaca"}
          </span>
          <ChevronRight className="size-5" aria-hidden />
        </Link>
      )}

      <Card
        title="Kebiasaan hari ini"
        action={<span className="text-sm font-bold">{Math.round(j.ratioOf(j.today) * 100)}%</span>}
      >
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <HabitList date={j.today} />
          <div className="flex flex-col justify-between rounded-3xl bg-linear-to-b from-brand-soft/70 to-transparent p-4">
            <WeekStalks days={stalks} />
            <dl className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <dt className="text-[13px] text-muted">Konsistensi minggu ini</dt>
                <dd className="text-2xl font-extrabold tracking-tight">
                  {Math.round(week * 100)}%
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">Streak</dt>
                <dd className="text-2xl font-extrabold tracking-tight">
                  {s.current} hari
                  {s.best > s.current && (
                    <span className="ml-2 text-[13px] font-medium text-muted">
                      terbaik {s.best}
                    </span>
                  )}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-[13px] text-muted">
              Satu hari terlewat tidak memutus streak. Lanjutkan saja besok.
            </p>
          </div>
        </div>
      </Card>

      <Card
        title="Kalender aktivitas"
        action={
          <Link
            to="/habits"
            className="flex min-h-11 items-center text-sm font-semibold text-brand-ink"
          >
            Riwayat
          </Link>
        }
      >
        <JourneyMap />
      </Card>

      <AdviceCard />

      <Card tone="plain" title="Grafik">
        <MetricCharts />
      </Card>

      <WeightSheet open={weighing} onClose={() => setWeighing(false)} weights={j.weights} />
    </div>
  );
}
