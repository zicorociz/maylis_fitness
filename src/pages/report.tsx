import { useState } from "react";
import { useNavigate } from "react-router";
import { Figure, hasFigure } from "@/components/art/figure";
import { WeekStalks } from "@/components/art/growth";
import { Card, Loaded, PageHeader, Select } from "@/components/ui";
import { useSets } from "@/lib/api";
import { addDays, formatShort, weekday, WEEKDAYS_SHORT } from "@/lib/dates";
import { dec, kg, num, signed } from "@/lib/format";
import { useJourney } from "@/lib/journey";
import { weeklyReport, weeksSince } from "@/lib/report";

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 text-2xl font-extrabold tracking-tight tabular-nums">{value}</dd>
      {detail && <dd className="text-[13px] text-muted">{detail}</dd>}
    </div>
  );
}

export default function ReportPage() {
  const j = useJourney();
  const navigate = useNavigate();
  const sets = useSets();
  const weeks = weeksSince(j.profile.start_date, j.today);
  // Laporan yang paling berguna adalah minggu terakhir yang lengkap; hari Minggu menampilkan minggu itu sendiri.
  const initial = weekday(j.today) === 7 ? weeks[0] : (weeks[1] ?? weeks[0]);
  const [week, setWeek] = useState(initial);
  return (
    <div>
      <PageHeader title="Laporan mingguan" tone="padi" back={() => void navigate("/progress")} />
      <Card tone="high" className="relative z-10 mb-4 grid items-end gap-5 md:grid-cols-2 lg:mx-7">
        <Select
          label="Minggu"
          value={week}
          onChange={(e) => setWeek(e.target.value)}
          className="self-start"
        >
          {weeks.map((w, i) => (
            <option key={w} value={w}>
              Minggu ke-{weeks.length - i} · {formatShort(w)} – {formatShort(addDays(w, 6))}
              {i === 0 ? " (berjalan)" : ""}
            </option>
          ))}
        </Select>
        <WeekStalks
          key={week}
          days={WEEKDAYS_SHORT.map((label, i) => {
            const date = addDays(week, i);
            const outside = date > j.today || date < j.profile.start_date;
            return { label, ratio: outside ? null : j.ratioOf(date), today: date === j.today };
          })}
        />
      </Card>
      <Loaded query={sets}>
        {(logs) => {
          const r = weeklyReport({
            weekOf: week,
            today: j.today,
            start: j.profile.start_date,
            weights: j.weights,
            dayOf: j.dayOf,
            ratioOf: j.ratioOf,
            planOf: j.planOf,
            sets: logs,
            targets: j.profile,
          });
          return (
            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2">
              <Card title="Ringkasan" className="lg:row-span-2">
                {r.running && (
                  <p className="mb-4 text-sm text-muted">
                    Minggu ini masih berjalan, jadi angkanya bisa berubah.
                  </p>
                )}
                <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
                  <Stat
                    label="Berat awal minggu"
                    value={r.weightStart !== null ? `${kg(r.weightStart)} kg` : "–"}
                  />
                  <Stat
                    label="Berat akhir minggu"
                    value={r.weightEnd !== null ? `${kg(r.weightEnd)} kg` : "–"}
                    detail={r.weightEnd === null ? "Belum ditimbang" : undefined}
                  />
                  <Stat
                    label="Perubahan"
                    value={r.weightChange !== null ? `${signed(r.weightChange)} kg` : "–"}
                  />
                  <Stat
                    label="Kebiasaan"
                    value={`${Math.round(r.habitRatio * 100)}%`}
                    detail="rata-rata per hari"
                  />
                  <Stat
                    label="Rata-rata kalori"
                    value={r.avgKcal !== null ? `${num(r.avgKcal)} kkal` : "–"}
                    detail={`${r.loggedDays} dari ${r.days} hari tercatat`}
                  />
                  <Stat
                    label="Rata-rata protein"
                    value={r.avgProtein !== null ? `${dec(r.avgProtein)} g` : "–"}
                    detail={`target ${j.profile.protein_min}–${j.profile.protein_max} g`}
                  />
                  <Stat
                    label="Sesi olahraga"
                    value={`${r.sessionsDone} dari ${r.sessionsPlanned}`}
                    detail={
                      r.sessionsStopped
                        ? `${r.sessionsStopped} hari istirahat karena kondisi tubuh`
                        : undefined
                    }
                  />
                </dl>
              </Card>
              <Card
                title="Evaluasi"
                delay={0.08}
                className="bg-linear-to-br from-card to-padi-soft/70"
              >
                <ul className="space-y-2">
                  {r.highlights.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <h3 className="mt-5 mb-2 font-bold">Untuk minggu berikutnya</h3>
                <ol className="list-decimal space-y-2 pl-5 marker:font-bold">
                  {r.recommendations.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ol>
              </Card>
              <Card title="Perkembangan repetisi" delay={0.14}>
                {r.reps.length ? (
                  <ul className="divide-y">
                    {r.reps.map((x) => (
                      <li key={x.slug} className="flex items-center gap-3 py-2.5 text-sm">
                        {hasFigure(x.slug) && (
                          <span className="h-10 w-14 shrink-0 rounded-xl bg-brand-soft/70 p-1">
                            <Figure frozen slug={x.slug} className="h-full w-full" />
                          </span>
                        )}
                        <span className="flex-1 font-semibold">{x.name}</span>
                        <span className="text-right tabular-nums">
                          {x.now} {x.unit}
                          <span className="block text-muted">
                            {x.before === null
                              ? "catatan pertama"
                              : x.now === x.before
                                ? "tetap"
                                : `sebelumnya ${x.before}`}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">Belum ada set yang dicatat minggu ini.</p>
                )}
              </Card>
            </div>
          );
        }}
      </Loaded>
    </div>
  );
}
