import { Link, useNavigate } from "react-router";
import { PhaseStrip } from "@/components/art/phase-strip";
import { TerraceScene } from "@/components/art/terrace-scene";
import { Card, cx, PageHeader, Progress } from "@/components/ui";
import { milestoneRecord } from "@/lib/body";
import { dateRange, formatShort, minDate } from "@/lib/dates";
import { dec, kg, mean, num, signed } from "@/lib/format";
import { useJourney } from "@/lib/journey";
import { dateOfDay, PHASES, PROGRAM_DAYS } from "@/lib/program";

export default function ProgramPage() {
  const j = useJourney();
  const navigate = useNavigate();
  const start = j.profile.start_date;
  return (
    <div>
      <PageHeader
        title="Program 90 hari"
        subtitle={
          j.day > PROGRAM_DAYS
            ? "Selesai. Pencatatan tetap bisa dilanjutkan."
            : `Hari ${j.day}, tersisa ${PROGRAM_DAYS - j.day} hari`
        }
        tone="langit"
        back={() => void navigate("/")}
      />
      <TerraceScene
        day={j.day}
        from={1}
        className="relative z-10 mb-5 h-64 rounded-[32px] shadow-e2 sm:h-80 lg:mx-7"
      />
      <Progress value={j.day / PROGRAM_DAYS} label="Hari program" className="mb-5 h-3 lg:mx-7" />
      <div className="space-y-4">
        {PHASES.map((p) => {
          const from = dateOfDay(start, p.from);
          const to = dateOfDay(start, p.to);
          const started = from <= j.today;
          const dates = started ? dateRange(from, minDate(to, j.today)) : [];
          const days = dates.map(j.dayOf);
          const eaten = days.filter((d) => d.kcal > 0);
          const inPhase = j.weights.filter((w) => w.log_date >= from && w.log_date <= to);
          const open = milestoneRecord(j.weights, start, p.from) ?? inPhase[0];
          const close = inPhase.at(-1);
          const current = started && j.today <= to;
          const stats: [string, string][] = started
            ? [
                [
                  "Berat",
                  open && close && open.log_date !== close.log_date
                    ? `${kg(open.weight_kg)} → ${kg(close.weight_kg)} kg (${signed(close.weight_kg - open.weight_kg)})`
                    : close
                      ? `${kg(close.weight_kg)} kg`
                      : "Belum ada catatan",
                ],
                [
                  "Rata-rata kalori",
                  eaten.length
                    ? `${num(mean(eaten.map((d) => d.kcal))!)} kkal`
                    : "Belum ada catatan",
                ],
                [
                  "Rata-rata protein",
                  eaten.length
                    ? `${dec(mean(eaten.map((d) => d.protein))!)} g`
                    : "Belum ada catatan",
                ],
                [
                  "Sesi olahraga",
                  `${days.filter((d) => d.sessions.some((s) => s.status === "completed")).length} dari ${dates.filter((d) => j.planOf(d).slot !== "rest").length} jadwal`,
                ],
                ["Kebiasaan", `${Math.round((mean(dates.map(j.ratioOf)) ?? 0) * 100)}% rata-rata`],
              ]
            : [];
          return (
            <Card
              key={p.id}
              tone={current ? "high" : "raised"}
              className={cx("overflow-hidden", current && "ring-2 ring-brand")}
            >
              <PhaseStrip
                phase={p.id}
                className={cx(
                  "mb-4 h-32 sm:h-40",
                  current ? "-mx-5 -mt-5 sm:-mx-6 sm:-mt-6" : "-mx-4 -mt-4 sm:-mx-5 sm:-mt-5",
                  !started && "opacity-60 saturate-50",
                )}
              />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight">
                    Fase {p.id}: {p.name}
                  </h2>
                  <p className="text-sm text-muted">
                    Hari {p.from}–{p.to} · {formatShort(from)} – {formatShort(to)}
                  </p>
                </div>
                <span
                  className={cx(
                    "shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold",
                    current ? "bg-brand text-on-brand" : "bg-sunken text-muted",
                  )}
                >
                  {current ? "Sekarang" : started ? "Selesai" : "Berikutnya"}
                </span>
              </div>
              <p className="mt-3">{p.summary}</p>
              <div className="mt-3 grid gap-5 md:grid-cols-2">
                <ul className="list-disc space-y-1 pl-5 text-sm marker:text-brand-ink">
                  {p.focus.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                {stats.length > 0 && (
                  <dl className="space-y-1.5 text-sm">
                    {stats.map(([k, v]) => (
                      <div
                        key={k}
                        className="flex justify-between gap-3 border-b pb-1.5 last:border-0"
                      >
                        <dt className="text-muted">{k}</dt>
                        <dd className="text-right font-semibold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
              {p.id === 3 && started && (
                <p className="mt-4 flex flex-wrap gap-x-5 text-sm font-semibold text-brand-ink">
                  <Link to="/progress?tab=size" className="flex min-h-11 items-center">
                    Bandingkan ukuran tubuh
                  </Link>
                  <Link to="/workout" className="flex min-h-11 items-center">
                    Lihat kekuatan
                  </Link>
                  <Link to="/profile" className="flex min-h-11 items-center">
                    Tentukan target baru
                  </Link>
                </p>
              )}
            </Card>
          );
        })}
      </div>
      <p className="mt-5 text-sm text-muted">
        Kenaikan 0,1–0,25 kg per minggu adalah panduan evaluasi, bukan kewajiban. Program ini
        membantu kebugaran, postur, dan kesehatan tulang, tetapi tidak menambah tinggi badan setelah
        lempeng pertumbuhan menutup.
      </p>
    </div>
  );
}
