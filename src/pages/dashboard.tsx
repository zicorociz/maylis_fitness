import { ChevronRight, Dumbbell, Flame, GlassWater, Plus, Beef, FileText } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { AdviceCard } from "@/components/advice-card";
import { HabitList } from "@/components/habit-list";
import { JourneyMap } from "@/components/journey-map";
import { WeightSheet } from "@/components/log-sheets";
import { MetricCharts } from "@/components/metric-charts";
import { Button, Card, Progress } from "@/components/ui";
import { useAddWater } from "@/lib/api";
import { weightProgress } from "@/lib/body";
import { dateRange, formatFull, formatLong, weekday } from "@/lib/dates";
import { kg, liters, num, dec, signed } from "@/lib/format";
import { streak, weekConsistency } from "@/lib/habits";
import { useJourney } from "@/lib/journey";
import { PROGRAM_DAYS } from "@/lib/program";

function Tile({
  icon,
  label,
  value,
  detail,
  ratio,
  color,
  to,
  action,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
  ratio?: number;
  color: string;
  to: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col rounded-2xl border bg-card p-4">
      <Link to={to} className="block flex-1">
        <span className="flex items-center gap-2 text-sm text-muted">
          <span style={{ color }} aria-hidden>
            {icon}
          </span>
          {label}
        </span>
        <span className="mt-2 block text-xl font-extrabold tracking-tight sm:text-2xl">
          {value}
        </span>
        <span className="mt-0.5 block text-[13px] text-muted">{detail}</span>
      </Link>
      {ratio !== undefined && (
        <Progress value={ratio} label={label} color={color} className="mt-3" />
      )}
      {action}
    </div>
  );
}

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
  const reportDay = weekday(j.today) === 7 || weekday(j.today) === 1;

  const workout = session
    ? { completed: "Selesai", in_progress: "Berjalan", stopped: "Istirahat dulu" }[session.status]
    : plan.slot === "rest"
      ? "Hari istirahat"
      : "Belum";

  return (
    <div className="space-y-4">
      <header className="flex items-end justify-between gap-3 pb-1">
        <div>
          <p className="text-sm text-muted">{formatLong(j.today)}</p>
          <h1 className="text-2xl font-extrabold tracking-tight">Halo, {p.display_name}</h1>
        </div>
        <Link
          to="/program"
          className="flex min-h-11 items-center gap-1 text-right text-sm leading-tight font-semibold text-brand-ink"
        >
          <span>
            {finished ? "90 hari selesai" : `Hari ${j.day} dari ${PROGRAM_DAYS}`}
            <span className="block font-medium text-muted">
              Fase {j.phase.id} · {j.phase.name}
            </span>
          </span>
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm text-muted">Berat badan terbaru</h2>
              <p className="mt-1 text-5xl font-extrabold tracking-tighter">
                {kg(j.latestWeight)}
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
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <Tile
            icon={<Flame className="size-4" />}
            label="Kalori"
            value={`${num(day.kcal)} kkal`}
            detail={`Target ${num(p.kcal_min)}–${num(p.kcal_max)}`}
            ratio={day.kcal / p.kcal_min}
            color="var(--c-kcal)"
            to="/nutrition"
          />
          <Tile
            icon={<Beef className="size-4" />}
            label="Protein"
            value={`${dec(day.protein)} g`}
            detail={`Target ${p.protein_min}–${p.protein_max} g`}
            ratio={day.protein / p.protein_min}
            color="var(--c-protein)"
            to="/nutrition"
          />
          <Tile
            icon={<GlassWater className="size-4" />}
            label="Air"
            value={`${liters(day.water)} L`}
            detail={`Target ${liters(p.water_target_ml)} L`}
            ratio={day.water / p.water_target_ml}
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
            icon={<Dumbbell className="size-4" />}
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
                  className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-soft px-3.5 text-sm font-semibold text-brand-ink"
                >
                  {session ? "Lanjutkan" : "Mulai"}
                </Link>
              ) : undefined
            }
          />
        </div>
      </div>

      {(reportDay || finished) && (
        <Link
          to={finished ? "/program" : "/report"}
          className="flex min-h-14 items-center gap-3 rounded-2xl bg-brand px-4 py-3 text-on-brand"
        >
          <FileText className="size-5 shrink-0" aria-hidden />
          <span className="flex-1 font-semibold">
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
        <HabitList date={j.today} />
        <dl className="mt-3 grid grid-cols-2 gap-3 border-t pt-4">
          <div>
            <dt className="text-[13px] text-muted">Konsistensi minggu ini</dt>
            <dd className="text-xl font-extrabold">{Math.round(week * 100)}%</dd>
          </div>
          <div>
            <dt className="text-[13px] text-muted">Streak</dt>
            <dd className="text-xl font-extrabold">
              {s.current} hari
              {s.best > s.current && (
                <span className="ml-2 text-[13px] font-medium text-muted">terbaik {s.best}</span>
              )}
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-[13px] text-muted">
          Satu hari terlewat tidak memutus streak. Lanjutkan saja besok.
        </p>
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

      <Card title="Grafik">
        <MetricCharts />
      </Card>

      <WeightSheet open={weighing} onClose={() => setWeighing(false)} weights={j.weights} />
    </div>
  );
}
