import { Check, HeartPulse, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { z } from "zod";
import { EmptyArt } from "@/components/art/empty-art";
import { Figure, hasFigure } from "@/components/art/figure";
import { RestTimer } from "@/components/rest-timer";
import {
  Button,
  Card,
  Confirm,
  cx,
  Empty,
  Field,
  FormError,
  IconButton,
  Loaded,
  PageHeader,
  Segmented,
  Sheet,
  Stepper,
  TextArea,
  useSynced,
} from "@/components/ui";
import {
  must,
  usePlans,
  useSessions,
  useSets,
  useWrite,
  type PlanExercise,
  type Session,
  type Update,
} from "@/lib/api";
import { formatLong, todayISO } from "@/lib/dates";
import { parseNumber } from "@/lib/format";
import { readForm, zOptionalNumber, type FormErrors } from "@/lib/forms";
import { useJourney } from "@/lib/journey";
import { supabase } from "@/lib/supabase";
import { progressStep, readyToProgress, targetText, unit, type SetLog } from "@/lib/workout";

type Difficulty = SetLog["difficulty"];
type LoggedExercise = Pick<
  PlanExercise,
  "slug" | "name" | "metric" | "target_min" | "target_max" | "side_label" | "cue" | "harder"
> & {
  id: string | null;
};

const EFFORT = ["Sangat ringan", "Ringan", "Pas", "Berat", "Sangat berat"];
const REASONS = [
  { value: "pain", label: "Ada nyeri" },
  { value: "unwell", label: "Kurang enak badan" },
  { value: "tired", label: "Terlalu lelah" },
  { value: "other", label: "Alasan lain" },
];

function SetRow({
  exercise,
  number,
  log,
  fallback,
  onSave,
  onRemove,
  busy,
}: {
  exercise: LoggedExercise;
  number: number;
  log?: SetLog;
  fallback: number;
  onSave: (value: number) => void;
  onRemove: () => void;
  busy: boolean;
}) {
  const [value, setValue] = useSynced(String(log?.value ?? fallback));
  const parsed = parseNumber(value);
  const valid = parsed !== null && Number.isInteger(parsed) && parsed >= 1 && parsed <= 1000;
  const dirty = !log || parsed !== log.value;
  return (
    <li className="flex items-center gap-2 py-1.5">
      <span className="w-11 shrink-0 text-sm text-muted">Set {number}</span>
      <div className="min-w-0 flex-1">
        <Stepper
          compact
          hideLabel
          label={`${exercise.name} set ${number} (${unit(exercise.metric)})`}
          value={value}
          onChange={setValue}
          step={exercise.metric === "reps" ? 1 : 5}
          min={1}
          max={1000}
        />
      </div>
      <span className="w-9 text-sm text-muted">{unit(exercise.metric)}</span>
      <button
        type="button"
        aria-pressed={Boolean(log) && !dirty}
        aria-label={
          log && !dirty
            ? `Batalkan ${exercise.name} set ${number}`
            : `Simpan ${exercise.name} set ${number}`
        }
        disabled={busy || (dirty && !valid)}
        onClick={() => (dirty ? onSave(parsed!) : onRemove())}
        className={cx(
          "press grid size-11 shrink-0 place-items-center rounded-2xl border-2 disabled:opacity-50",
          log && !dirty
            ? "check-pop border-brand bg-brand text-on-brand shadow-brand"
            : "text-muted hover:border-brand-ink hover:text-brand-ink",
        )}
      >
        <Check className="size-5" strokeWidth={3} aria-hidden />
      </button>
    </li>
  );
}

function ExerciseCard({
  session,
  exercise,
  logs,
  allSets,
  sets,
  onRest,
}: {
  session: Session;
  exercise: LoggedExercise;
  logs: SetLog[];
  allSets: SetLog[];
  sets: number;
  onRest: () => void;
}) {
  const [extra, setExtra] = useState(0);
  const count = Math.min(10, Math.max(sets, ...logs.map((l) => l.set_number)) + extra);
  const difficulty: Difficulty = logs[0]?.difficulty ?? "ok";
  // Angka awal mengikuti sesi sebelumnya supaya biasanya cukup satu ketukan.
  const previous = allSets
    .filter(
      (s) =>
        s.exercise_slug === exercise.slug &&
        s.session_id !== session.id &&
        s.session_date <= session.session_date,
    )
    .sort((a, b) => b.session_date.localeCompare(a.session_date));
  const last = previous.filter((s) => s.session_id === previous[0]?.session_id);

  const save = useWrite(
    async (v: { set: number; value: number }) =>
      must(
        supabase.from("exercise_logs").upsert(
          {
            session_id: session.id,
            exercise_slug: exercise.slug,
            exercise_name: exercise.name,
            metric: exercise.metric,
            set_number: v.set,
            value: v.value,
            difficulty,
          },
          { onConflict: "session_id,exercise_slug,set_number" },
        ),
      ),
    { touches: ["sets"], onSuccess: () => session.status === "in_progress" && onRest() },
  );
  const remove = useWrite(
    async (set: number) =>
      must(
        supabase
          .from("exercise_logs")
          .delete()
          .eq("session_id", session.id)
          .eq("exercise_slug", exercise.slug)
          .eq("set_number", set),
      ),
    { touches: ["sets"] },
  );
  const rate = useWrite(
    async (d: Difficulty) =>
      must(
        supabase
          .from("exercise_logs")
          .update({ difficulty: d })
          .eq("session_id", session.id)
          .eq("exercise_slug", exercise.slug),
      ),
    { touches: ["sets"] },
  );
  const step = progressStep(exercise.metric);
  const raise = useWrite(
    async () =>
      must(
        supabase
          .from("workout_plan_exercises")
          .update({
            target_min: exercise.target_min + step,
            target_max: exercise.target_max + step,
          })
          .eq("id", exercise.id!),
      ),
    { touches: ["plans"], success: `Target ${exercise.name} dinaikkan` },
  );
  const ready =
    exercise.id !== null && session.plan_code !== "MOBILITY" && readyToProgress(allSets, exercise);
  const complete = logs.length >= sets;

  return (
    <Card>
      {hasFigure(exercise.slug) && (
        <div
          className="stage -mx-1 -mt-1 mb-4 rounded-[20px] px-4 pt-3 pb-1 transition-colors duration-700"
          data-done={complete || undefined}
        >
          <Figure
            slug={exercise.slug}
            label={`Peraga ${exercise.name}`}
            className="mx-auto h-36 w-full"
          />
        </div>
      )}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">{exercise.name}</h2>
          <p className="text-sm text-muted">{targetText(exercise)}</p>
        </div>
        {complete && (
          <span className="check-pop shrink-0 rounded-full bg-padi-soft px-3 py-1 text-sm font-bold text-padi-ink">
            Lengkap
          </span>
        )}
      </div>
      {exercise.cue && <p className="mt-2 text-sm text-muted">{exercise.cue}</p>}
      <ul className="mt-2">
        {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
          <SetRow
            key={n}
            exercise={exercise}
            number={n}
            log={logs.find((l) => l.set_number === n)}
            fallback={
              last.find((l) => l.set_number === n)?.value ??
              last.at(-1)?.value ??
              exercise.target_min
            }
            busy={save.isPending || remove.isPending}
            onSave={(value) => save.mutate({ set: n, value })}
            onRemove={() => remove.mutate(n)}
          />
        ))}
      </ul>
      {count < 10 && session.plan_code !== "MOBILITY" && (
        <Button size="sm" variant="ghost" onClick={() => setExtra((v) => v + 1)}>
          <Plus className="size-4" aria-hidden /> Tambah set
        </Button>
      )}
      {logs.length > 0 && session.plan_code !== "MOBILITY" && (
        <div className="mt-2">
          <p className="mb-1.5 text-[13px] text-muted">Terasa bagaimana?</p>
          <Segmented
            label={`Tingkat kesulitan ${exercise.name}`}
            value={rate.isPending ? rate.variables : difficulty}
            onChange={(d) => rate.mutate(d)}
            options={[
              { value: "easy", label: "Ringan" },
              { value: "ok", label: "Pas" },
              { value: "hard", label: "Berat" },
            ]}
          />
        </div>
      )}
      {ready && (
        <div className="mt-3 rounded-xl bg-brand-soft p-3.5 text-sm text-brand-ink">
          <p>
            <strong>Siap naik tingkat.</strong> Dua sesi terakhir mencapai target atas.
            {exercise.harder && ` Pilihan lain: ${exercise.harder}`}
          </p>
          <Button size="sm" className="mt-2" busy={raise.isPending} onClick={() => raise.mutate()}>
            Naikkan target +{step} {unit(exercise.metric)}
          </Button>
        </div>
      )}
    </Card>
  );
}

const finishSchema = z.object({
  duration_min: zOptionalNumber("Durasi", 1, 600, { integer: true }),
  note: z.string().trim().max(1000, "Catatan maksimal 1.000 karakter."),
});

function SessionView({ session }: { session: Session }) {
  const { profile } = useJourney();
  const navigate = useNavigate();
  const plans = usePlans();
  const sets = useSets();
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [sheet, setSheet] = useState<"finish" | "stop" | "delete" | null>(null);
  const [effort, setEffort] = useState<number | null>(session.difficulty);
  const [errors, setErrors] = useState<FormErrors>({});
  const close = () => setSheet(null);

  const update = useWrite(
    async (patch: Update<"workout_sessions">) =>
      must(supabase.from("workout_sessions").update(patch).eq("id", session.id)),
    {
      touches: ["sessions", "days"],
      inline: true,
      onSuccess: (_, patch) => {
        close();
        setRestUntil(null);
        if (patch.status === "completed") void navigate("/workout");
      },
    },
  );
  const remove = useWrite(
    async () => must(supabase.from("workout_sessions").delete().eq("id", session.id)),
    {
      touches: ["sessions", "days", "sets"],
      success: "Sesi latihan dihapus",
      onSuccess: () => void navigate("/workout", { replace: true }),
    },
  );

  function finish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = readForm(finishSchema, e.currentTarget);
    setErrors(r.errors ?? {});
    if (r.data)
      update.mutate({
        ...r.data,
        status: "completed",
        stop_reason: null,
        difficulty: effort,
        finished_at: session.finished_at ?? new Date().toISOString(),
      });
  }

  const elapsed = Math.round((Date.now() - new Date(session.started_at).getTime()) / 60_000);
  const guessed =
    session.duration_min ??
    (session.session_date === todayISO() && elapsed >= 1 && elapsed <= 180 ? elapsed : "");
  const isWalk = session.plan_code === "WALK";

  return (
    <div>
      <PageHeader
        title={session.plan_name}
        tone="hutan"
        subtitle={formatLong(session.session_date)}
        back={() => void navigate("/workout")}
        action={
          <IconButton
            label="Hapus sesi"
            className="hero-ink hover:bg-white/20!"
            onClick={() => setSheet("delete")}
          >
            <Trash2 className="size-5" />
          </IconButton>
        }
      />
      {session.status !== "in_progress" && (
        <div className="relative z-10 mb-4 flex items-center gap-4 rounded-[28px] border border-line/50 bg-card p-5 shadow-e2">
          <div className="grid h-24 w-28 shrink-0 place-items-center [&_.empty-art_svg]:h-19">
            {session.status === "completed" ? (
              <EmptyArt kind="star" />
            ) : (
              <Figure slug="rest" className="w-full" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xl font-extrabold tracking-tight">
              {session.status === "completed" ? "Latihan selesai" : "Istirahat dulu hari ini"}
            </p>
            <p className="mt-0.5 text-sm">
              {session.status === "completed"
                ? [
                    session.duration_min && `${session.duration_min} menit`,
                    session.difficulty && `terasa ${EFFORT[session.difficulty - 1].toLowerCase()}`,
                  ]
                    .filter(Boolean)
                    .join(", ") || "Tercatat."
                : "Mendengarkan tubuh adalah bagian dari latihan. Hari ini tidak mengurangi konsistensi. Jika nyeri menetap, periksakan ke dokter."}
            </p>
            {session.note && <p className="mt-2 text-sm">“{session.note}”</p>}
          </div>
        </div>
      )}
      {isWalk ? (
        <Card tone="high" className="relative z-10">
          <div className="stage mb-4 rounded-3xl p-4">
            <Figure slug="walk" label="Peraga jalan kaki" className="mx-auto h-44 w-full" />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">
            Jalan kaki {session.duration_min ?? 20} menit
          </h2>
          <p className="mt-1 text-muted">
            Jalan dengan kecepatan yang masih nyaman untuk mengobrol. Setelah selesai, simpan durasi
            sebenarnya.
          </p>
        </Card>
      ) : (
        <Loaded query={plans}>
          {(allPlans) => (
            <Loaded query={sets}>
              {(allSets) => {
                const mine = allSets.filter((s) => s.session_id === session.id);
                const planned: LoggedExercise[] =
                  allPlans.find((p) => p.code === session.plan_code)?.exercises ?? [];
                return (
                  <div className="relative z-10 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
                    {planned.map((e) => (
                      <ExerciseCard
                        key={e.slug}
                        session={session}
                        exercise={e}
                        logs={mine.filter((l) => l.exercise_slug === e.slug)}
                        allSets={allSets}
                        sets={session.plan_code === "MOBILITY" ? 1 : profile.sets_per_exercise}
                        onRest={() =>
                          session.plan_code !== "MOBILITY" &&
                          setRestUntil(Date.now() + profile.rest_seconds * 1000)
                        }
                      />
                    ))}
                  </div>
                );
              }}
            </Loaded>
          )}
        </Loaded>
      )}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Button className="flex-1" onClick={() => setSheet("finish")}>
          {session.status === "completed" ? "Ubah ringkasan" : "Selesai latihan"}
        </Button>
        {session.status === "in_progress" && (
          <Button variant="outline" className="flex-1" onClick={() => setSheet("stop")}>
            <HeartPulse className="size-4" aria-hidden /> Berhenti, tubuh perlu istirahat
          </Button>
        )}
      </div>
      {restUntil !== null && (
        <RestTimer
          key={restUntil}
          endsAt={restUntil}
          onClose={() => setRestUntil(null)}
          onExtend={() => setRestUntil((t) => (t ?? Date.now()) + 15_000)}
        />
      )}
      <Sheet open={sheet === "finish"} onClose={close} title="Selesai latihan">
        <form onSubmit={finish} noValidate className="space-y-4">
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Seberapa berat sesi ini?</legend>
            <div className="grid grid-cols-5 gap-1.5">
              {EFFORT.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={effort === i + 1}
                  onClick={() => setEffort(i + 1)}
                  className={cx(
                    "press flex min-h-16 flex-col items-center justify-center rounded-2xl border px-1 text-center text-[11px] leading-tight",
                    effort === i + 1
                      ? "border-brand bg-brand-soft font-semibold text-brand-ink"
                      : "text-muted",
                  )}
                >
                  <span className="text-base font-bold">{i + 1}</span>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <Field
            label="Durasi"
            name="duration_min"
            inputMode="numeric"
            suffix="menit"
            defaultValue={guessed}
            error={errors.duration_min}
          />
          <TextArea
            label="Catatan (opsional)"
            name="note"
            maxLength={1000}
            defaultValue={session.note}
          />
          <FormError error={errors.note ?? update.error} />
          <Button type="submit" className="w-full" busy={update.isPending}>
            Simpan
          </Button>
        </form>
      </Sheet>
      <Sheet open={sheet === "stop"} onClose={close} title="Berhenti untuk hari ini">
        <p className="text-muted">
          Keputusan yang baik. Set yang sudah tercatat tetap tersimpan, dan hari ini tidak
          mengurangi konsistensi.
        </p>
        <div className="mt-4 grid gap-2">
          {REASONS.map((r) => (
            <Button
              key={r.value}
              variant="outline"
              busy={update.isPending && update.variables.stop_reason === r.value}
              disabled={update.isPending}
              onClick={() =>
                update.mutate({
                  status: "stopped",
                  stop_reason: r.value,
                  finished_at: new Date().toISOString(),
                })
              }
            >
              {r.label}
            </Button>
          ))}
        </div>
        <div className="mt-3">
          <FormError error={update.error} />
        </div>
      </Sheet>
      <Confirm
        open={sheet === "delete"}
        onClose={close}
        onConfirm={() => remove.mutate()}
        busy={remove.isPending}
        title="Hapus sesi ini?"
        body="Semua set yang tercatat di sesi ini ikut terhapus dan tidak bisa dikembalikan."
      />
    </div>
  );
}

export default function SessionPage() {
  const { id } = useParams();
  const sessions = useSessions();
  return (
    <Loaded query={sessions}>
      {(all) => {
        const session = all.find((s) => s.id === id);
        return session ? (
          <SessionView key={session.id} session={session} />
        ) : (
          <Empty
            art="mat"
            title="Sesi tidak ditemukan"
            body="Mungkin sudah dihapus. Buka Workout untuk melihat riwayat."
          />
        );
      }}
    </Loaded>
  );
}
