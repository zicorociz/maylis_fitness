import { ChevronRight, Settings2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router";
import { Figure } from "@/components/art/figure";
import { TodayMoves } from "@/components/art/today-moves";
import { Chart } from "@/components/lazy-chart";
import {
  Button,
  Card,
  cx,
  Empty,
  Field,
  FormError,
  Loaded,
  PageHeader,
  Select,
  Sheet,
} from "@/components/ui";
import {
  must,
  usePlans,
  useSessions,
  useSets,
  useUpdateProfile,
  useWrite,
  type Plan,
  type Session,
} from "@/lib/api";
import {
  addDays,
  formatLong,
  startOfWeek,
  todayISO,
  WEEKDAYS,
  WEEKDAYS_SHORT,
  dateRange,
} from "@/lib/dates";
import { num } from "@/lib/format";
import { useJourney } from "@/lib/journey";
import type { PlanCode, ScheduleRow, Slot } from "@/lib/program";
import { supabase } from "@/lib/supabase";
import { exerciseHistory, readyForMoreSets, unit } from "@/lib/workout";

const STATUS: Record<Session["status"], string> = {
  completed: "Selesai",
  in_progress: "Belum ditutup",
  stopped: "Istirahat dulu",
};

function StartSheet({
  open,
  onClose,
  plans,
  onStart,
  busy,
}: {
  open: boolean;
  onClose: () => void;
  plans: Plan[];
  onStart: (code: PlanCode, date: string) => void;
  busy: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Pilih latihan">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const date = String(f.get("date"));
          onStart(
            String(f.get("plan")) as PlanCode,
            date && date <= todayISO() ? date : todayISO(),
          );
        }}
      >
        <Select label="Latihan" name="plan">
          {plans.map((p) => (
            <option key={p.code} value={p.code}>
              {p.name}
            </option>
          ))}
        </Select>
        <Field
          label="Tanggal"
          name="date"
          type="date"
          defaultValue={todayISO()}
          max={todayISO()}
          hint="Lupa mencatat kemarin? Pilih tanggalnya di sini."
        />
        <Button type="submit" className="w-full" busy={busy}>
          Buka latihan
        </Button>
      </form>
    </Sheet>
  );
}

const SLOTS: Record<Slot, string> = {
  strength: "Workout A/B",
  walk: "Jalan kaki",
  mobility: "Mobility",
  rest: "Istirahat",
};

function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { schedule, profile } = useJourney();
  const [rows, setRows] = useState<ScheduleRow[] | null>(null);
  const [error, setError] = useState("");
  const current = rows ?? schedule;
  const close = () => {
    setRows(null);
    setError("");
    onClose();
  };
  const profileUpdate = useUpdateProfile("Pengaturan latihan tersimpan", close);
  const save = useWrite(
    async (v: ScheduleRow[]) => must(supabase.from("workout_schedule").upsert(v)),
    { touches: ["schedule"], inline: true },
  );
  const edit = (weekday: number, patch: Partial<ScheduleRow>) =>
    setRows(current.map((r) => (r.weekday === weekday ? { ...r, ...patch } : r)));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (current.every((r) => r.slot !== "rest"))
      return setError("Sisakan minimal satu hari istirahat dalam seminggu.");
    if (
      current.some(
        (r) =>
          r.duration_min !== null &&
          (r.duration_min < 1 || r.duration_min > 240 || !Number.isInteger(r.duration_min)),
      )
    )
      return setError("Durasi harus antara 1 dan 240 menit.");
    setError("");
    try {
      if (rows) await save.mutateAsync(current);
      profileUpdate.mutate({
        sets_per_exercise: Number(f.get("sets")),
        rest_seconds: Number(f.get("rest")),
      });
    } catch {
      /* ditampilkan lewat save.error */
    }
  }
  return (
    <Sheet open={open} onClose={close} title="Atur latihan">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Select label="Set per gerakan" name="sets" defaultValue={profile.sets_per_exercise}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} set
              </option>
            ))}
          </Select>
          <Select label="Istirahat antarset" name="rest" defaultValue={profile.rest_seconds}>
            {[...new Set([60, 75, 90, 120, profile.rest_seconds])]
              .sort((a, b) => a - b)
              .map((n) => (
                <option key={n} value={n}>
                  {n} detik
                </option>
              ))}
          </Select>
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Jadwal mingguan</legend>
          <p className="mb-2 text-[13px] text-muted">
            Workout A dan B bergantian otomatis pada hari kekuatan.
          </p>
          <ul className="space-y-2">
            {current.map((r) => (
              <li key={r.weekday} className="grid grid-cols-[72px_1fr_84px] items-center gap-2">
                <span className="text-sm font-semibold">{WEEKDAYS[r.weekday - 1]}</span>
                <select
                  aria-label={`Latihan hari ${WEEKDAYS[r.weekday - 1]}`}
                  value={r.slot}
                  onChange={(e) => {
                    const slot = e.target.value as Slot;
                    edit(r.weekday, {
                      slot,
                      duration_min: slot === "walk" ? 20 : slot === "mobility" ? 10 : null,
                    });
                  }}
                  className="min-h-11 rounded-xl border bg-card px-3"
                >
                  {Object.entries(SLOTS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                {r.duration_min !== null ? (
                  <input
                    aria-label={`Durasi hari ${WEEKDAYS[r.weekday - 1]} dalam menit`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={240}
                    value={r.duration_min || ""}
                    onChange={(e) => edit(r.weekday, { duration_min: Number(e.target.value) })}
                    className="min-h-11 w-full rounded-xl border bg-card px-3"
                  />
                ) : (
                  <span />
                )}
              </li>
            ))}
          </ul>
        </fieldset>
        <FormError error={error || save.error || profileUpdate.error} />
        <Button type="submit" className="w-full" busy={save.isPending || profileUpdate.isPending}>
          Simpan
        </Button>
      </form>
    </Sheet>
  );
}

const SLOT_FIGURE: Record<PlanCode | "REST", string> = {
  A: "squat",
  B: "bird-dog",
  WALK: "walk",
  MOBILITY: "cat-cow",
  REST: "rest",
};

function HeroMove() {
  const j = useJourney();
  // Peraga di kartu menampilkan latihan hari ini, jadi kepala halaman memakai gerakan lain.
  const walking = j.planOf(j.today).slot === "walk";
  return (
    <Figure slug={walking ? "squat" : "walk"} className="hero-figure -mr-6 w-52 sm:mr-0 sm:w-64" />
  );
}

export default function WorkoutPage() {
  const j = useJourney();
  const navigate = useNavigate();
  const plans = usePlans();
  const sessions = useSessions();
  const sets = useSets();
  const [picking, setPicking] = useState(false);
  const [settings, setSettings] = useState(false);
  const [slug, setSlug] = useState("squat");
  const [showAll, setShowAll] = useState(false);
  const moreSets = useUpdateProfile("Mulai sesi berikutnya: 3 set");

  const start = useWrite(
    async ({ code, date }: { code: PlanCode; date: string }) => {
      const existing = sessions.data?.find((s) => s.session_date === date && s.plan_code === code);
      if (existing) return existing.id;
      const plan = plans.data!.find((p) => p.code === code)!;
      const planned = j.planOf(date);
      const row = await must(
        supabase
          .from("workout_sessions")
          .insert({
            session_date: date,
            plan_code: code,
            plan_name: plan.name,
            duration_min: planned.code === code ? planned.duration : null,
          })
          .select("id")
          .single(),
      );
      return row!.id;
    },
    { touches: ["sessions", "days"], onSuccess: (id) => void navigate(`/workout/${id}`) },
  );

  const plan = j.planOf(j.today);
  const todaySession = j.dayOf(j.today).sessions.find((s) => s.plan_code === plan.code);
  const week = dateRange(startOfWeek(j.today), addDays(startOfWeek(j.today), 6));

  return (
    <div>
      <PageHeader
        title="Workout"
        tone="hutan"
        art={<HeroMove />}
        subtitle={`${j.profile.sets_per_exercise} set per gerakan, istirahat ${j.profile.rest_seconds} detik`}
        action={
          <Button size="sm" variant="outline" onClick={() => setSettings(true)}>
            <Settings2 className="size-4" aria-hidden /> Atur
          </Button>
        }
      />
      <Loaded query={plans}>
        {(allPlans) => {
          const todayPlan = allPlans.find((p) => p.code === plan.code);
          const strength = allPlans
            .filter((p) => p.kind === "strength")
            .flatMap((p) => p.exercises);
          const upgrade = readyForMoreSets({
            day: j.day,
            sets: j.profile.sets_per_exercise,
            logs: sets.data ?? [],
            exercises: strength,
          });
          return (
            <div className="space-y-4">
              <Card tone="high" className="relative z-10">
                <p className="text-sm font-semibold text-muted">Hari ini</p>
                <h2 className="text-3xl font-extrabold tracking-tight">{plan.label}</h2>
                {plan.slot === "rest" ? (
                  <p className="mt-1 text-muted">Otot tumbuh saat istirahat. Nikmati harinya.</p>
                ) : plan.slot === "walk" ? (
                  <p className="mt-1 text-muted">
                    Langkah santai yang masih nyaman untuk mengobrol.
                  </p>
                ) : (
                  <TodayMoves exercises={todayPlan?.exercises ?? []} />
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {plan.code && (
                    <Button
                      className="flex-1"
                      busy={start.isPending}
                      disabled={!sessions.data}
                      onClick={() => start.mutate({ code: plan.code!, date: j.today })}
                    >
                      {todaySession
                        ? {
                            completed: "Lihat catatan",
                            in_progress: "Lanjutkan latihan",
                            stopped: "Lihat catatan",
                          }[todaySession.status]
                        : "Mulai latihan"}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="flex-1"
                    disabled={!sessions.data}
                    onClick={() => setPicking(true)}
                  >
                    Latihan lain
                  </Button>
                </div>
                <p className="mt-3 text-[13px] text-muted">
                  Nyeri atau kurang sehat? Lewati hari ini. Hari istirahat karena kondisi tubuh
                  tidak mengurangi konsistensi setelah Anda menandainya di dalam sesi.
                </p>
              </Card>

              {upgrade && (
                <section className="rounded-[28px] bg-linear-to-br from-padi-soft to-brand-soft p-5 text-brand-ink">
                  <h2 className="text-lg font-extrabold tracking-tight">Siap naik ke 3 set?</h2>
                  <p className="mt-1 text-sm">
                    Dua sesi terakhir memenuhi target tanpa set yang terasa berat. Naikkan jika
                    teknik Anda juga tetap baik.
                  </p>
                  <Button
                    size="sm"
                    className="mt-3"
                    busy={moreSets.isPending}
                    onClick={() => moreSets.mutate({ sets_per_exercise: 3 })}
                  >
                    Naik ke 3 set
                  </Button>
                  <FormError error={moreSets.error} />
                </section>
              )}

              <Card title="Minggu ini">
                <ul className="grid gap-1.5 md:grid-cols-7 md:gap-2">
                  {week.map((d, i) => {
                    const p = j.planOf(d);
                    const s = j.dayOf(d).sessions;
                    const status = s.some((x) => x.status === "completed")
                      ? "Selesai"
                      : s.some((x) => x.status === "stopped")
                        ? "Istirahat dulu"
                        : s.length
                          ? "Belum ditutup"
                          : "";
                    return (
                      <li
                        key={d}
                        className={cx(
                          "relative flex min-h-14 items-center gap-3 rounded-2xl pr-3 text-sm md:flex-col md:items-start md:gap-0 md:p-3",
                          d === j.today ? "stage font-bold" : "md:bg-sunken/60",
                        )}
                      >
                        <Figure
                          frozen
                          slug={SLOT_FIGURE[p.code ?? "REST"]}
                          className={cx(
                            "h-12 w-16 shrink-0 md:order-2 md:my-1 md:h-16 md:w-full",
                            d > j.today && "opacity-55",
                          )}
                        />
                        <span className="w-8 text-muted md:order-1 md:w-auto">
                          {WEEKDAYS_SHORT[i]}
                        </span>
                        <span className="flex-1 leading-tight md:order-3">{p.label}</span>
                        <span
                          className={cx(
                            "md:order-4 md:mt-1 md:min-h-5",
                            status === "Selesai" ? "font-semibold text-brand-ink" : "text-muted",
                          )}
                        >
                          {status || (d === j.today ? "Hari ini" : "")}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </Card>

              <Card title="Peningkatan repetisi">
                <Select
                  label="Gerakan"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="mb-4 sm:max-w-xs"
                >
                  {strength.map((e) => (
                    <option key={e.slug} value={e.slug}>
                      {e.name}
                    </option>
                  ))}
                </Select>
                <Loaded query={sets}>
                  {(logs) => {
                    const e = strength.find((x) => x.slug === slug) ?? strength[0];
                    return (
                      <Chart
                        title={`Set terbaik ${e.name}`}
                        type="line"
                        unit={unit(e.metric)}
                        format={num}
                        rows={exerciseHistory(logs, slug).map((p) => ({
                          date: p.date,
                          best: p.best,
                        }))}
                        series={[{ key: "best", label: "Set terbaik", color: "var(--c-weight)" }]}
                        target={{ value: e.target_max, label: "Target" }}
                        empty="Catat set gerakan ini untuk melihat peningkatannya."
                      />
                    );
                  }}
                </Loaded>
              </Card>

              <Card tone="plain" title="Riwayat latihan">
                <Loaded query={sessions}>
                  {(all) =>
                    all.length ? (
                      <>
                        <ul className="divide-y">
                          {all.slice(0, showAll ? undefined : 6).map((s) => (
                            <li key={s.id}>
                              <Link
                                to={`/workout/${s.id}`}
                                className="press group flex min-h-16 items-center gap-3 rounded-2xl py-2 hover:bg-card/80"
                              >
                                <span className="grid h-12 w-16 shrink-0 place-items-center rounded-2xl bg-brand-soft/70 p-1">
                                  <Figure
                                    frozen
                                    slug={SLOT_FIGURE[s.plan_code]}
                                    className="h-full"
                                  />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block font-semibold">{s.plan_name}</span>
                                  <span className="block text-sm text-muted">
                                    {formatLong(s.session_date)}
                                    {s.duration_min ? ` · ${s.duration_min} menit` : ""}
                                  </span>
                                </span>
                                <span
                                  className={cx(
                                    "text-sm",
                                    s.status === "completed"
                                      ? "font-semibold text-brand-ink"
                                      : "text-muted",
                                  )}
                                >
                                  {STATUS[s.status]}
                                </span>
                                <ChevronRight className="size-4 text-muted" aria-hidden />
                              </Link>
                            </li>
                          ))}
                        </ul>
                        {all.length > 6 && (
                          <Button size="sm" variant="ghost" onClick={() => setShowAll((v) => !v)}>
                            {showAll ? "Tampilkan sedikit" : `Tampilkan semua (${all.length})`}
                          </Button>
                        )}
                      </>
                    ) : (
                      <Empty
                        art="mat"
                        title="Belum ada latihan"
                        body="Sesi pertama Anda akan muncul di sini."
                      />
                    )
                  }
                </Loaded>
              </Card>

              <StartSheet
                open={picking}
                onClose={() => setPicking(false)}
                plans={allPlans}
                busy={start.isPending}
                onStart={(code, date) => start.mutate({ code, date })}
              />
            </div>
          );
        }}
      </Loaded>
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
    </div>
  );
}
