import { Camera, FileText, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { BodyMap, PoseGuide } from "@/components/art/body";
import { GrowthPlant } from "@/components/art/growth";
import { AdviceCard } from "@/components/advice-card";
import { Chart } from "@/components/lazy-chart";
import { MEASURES, MeasurementSheet, WeightSheet, zPastDate } from "@/components/log-sheets";
import { CountUp, Stagger, StaggerItem } from "@/components/motion";
import {
  Button,
  Card,
  Confirm,
  Empty,
  Field,
  FormError,
  IconButton,
  Loaded,
  PageHeader,
  Segmented,
  Select,
  Sheet,
} from "@/components/ui";
import {
  useMeasurements,
  usePhotoBlob,
  usePhotos,
  useWrite,
  type Measurement,
  type Photo,
  type Weight,
} from "@/lib/api";
import { MILESTONES, milestoneRecord, weightProgress } from "@/lib/body";
import { formatFull, formatShort, todayISO } from "@/lib/dates";
import { friendlyError } from "@/lib/errors";
import { dec, kg, signed } from "@/lib/format";
import { useJourney } from "@/lib/journey";
import { deletePhoto, PhotoError, uploadPhoto } from "@/lib/photos";
import { dateOfDay } from "@/lib/program";

type Tab = "weight" | "size" | "photo";
const POSES: Record<string, string> = { front: "Depan", side: "Samping", back: "Belakang" };

function MilestoneTable({
  rows,
}: {
  rows: { label: string; values: (number | null)[]; format: (n: number) => string }[];
}) {
  const { profile, today } = useJourney();
  return (
    <div
      className="-mx-1 overflow-x-auto px-1"
      tabIndex={0}
      role="region"
      aria-label="Perbandingan hari 1, 30, 60, dan 90"
    >
      <table className="w-full text-[13px] tabular-nums sm:text-sm">
        <thead>
          <tr className="border-b text-muted">
            <th className="py-2 pr-2 text-left font-medium">
              <span className="sr-only">Ukuran</span>
            </th>
            {MILESTONES.map((d) => (
              <th key={d} className="py-2 pl-1.5 text-right font-medium">
                Hari {d}
                <span className="block text-xs">
                  {formatShort(dateOfDay(profile.start_date, d))}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b last:border-0">
              <th className="py-2.5 pr-2 text-left font-semibold">{r.label}</th>
              {r.values.map((v, i) => {
                const first = r.values[0];
                return (
                  <td key={MILESTONES[i]} className="py-2.5 pl-1.5 text-right">
                    {v === null ? (
                      <span className="text-muted">
                        {dateOfDay(profile.start_date, MILESTONES[i]) > today ? "Nanti" : "–"}
                      </span>
                    ) : (
                      <>
                        <span className="font-semibold">{r.format(v)}</span>
                        {i > 0 && first !== null && (
                          <span className="block text-xs text-muted">
                            {signed(v - first, r.format)}
                          </span>
                        )}
                      </>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function WeightTab() {
  const { weights, profile, latestWeight } = useJourney();
  const w = weightProgress(latestWeight, profile);
  const [open, setOpen] = useState(false);
  const [entry, setEntry] = useState<Weight | null>(null);
  const [all, setAll] = useState(false);
  const recent = [...weights].reverse();
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Card tone="high" className="growth-card relative overflow-hidden">
          <p className="text-5xl font-extrabold tracking-tighter tabular-nums">
            <CountUp value={latestWeight} format={kg} />
            <span className="ml-1.5 text-lg font-bold tracking-normal text-muted">kg</span>
          </p>
          <p className="mt-1 text-sm text-muted">
            {w.next
              ? `${kg(w.remaining)} kg lagi ke ${w.next.label.toLowerCase()}`
              : "Semua target tercapai"}
          </p>
          <GrowthPlant
            start={profile.start_weight_kg}
            current={latestWeight}
            targets={[profile.target_1_kg, profile.target_2_kg, profile.target_long_kg]}
            className="mx-auto mt-2 h-60 w-full"
          />
        </Card>
        <Card
          title="Perubahan berat badan"
          delay={0.08}
          action={
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="size-4" aria-hidden /> Catat
            </Button>
          }
        >
          <Chart
            title="Perubahan berat badan"
            type="line"
            unit="kg"
            format={kg}
            rows={weights.map((w) => ({ date: w.log_date, weight: w.weight_kg }))}
            series={[{ key: "weight", label: "Berat", color: "var(--c-weight)" }]}
            empty="Catat berat badan pertama Anda."
          />
        </Card>
      </div>
      <AdviceCard />
      <Card title="Perbandingan">
        <MilestoneTable
          rows={[
            {
              label: "Berat",
              format: kg,
              values: MILESTONES.map(
                (d) => milestoneRecord(weights, profile.start_date, d)?.weight_kg ?? null,
              ),
            },
          ]}
        />
        <p className="mt-2 text-[13px] text-muted">
          Dalam kg, dari catatan terdekat (maksimal selisih 5 hari).
        </p>
      </Card>
      <Card tone="plain" title="Riwayat">
        {recent.length ? (
          <>
            <ul className="divide-y">
              {recent.slice(0, all ? undefined : 7).map((w, i) => {
                const before = recent[i + 1];
                return (
                  <li key={w.id} className="flex min-h-14 items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{kg(w.weight_kg)} kg</span>
                      <span className="block truncate text-sm text-muted">
                        {formatFull(w.log_date)}
                        {w.note && ` · ${w.note}`}
                      </span>
                    </span>
                    {before && (
                      <span className="text-sm text-muted">
                        {signed(w.weight_kg - before.weight_kg)}
                      </span>
                    )}
                    <IconButton
                      label={`Edit berat ${formatFull(w.log_date)}`}
                      onClick={() => {
                        setEntry(w);
                        setOpen(true);
                      }}
                    >
                      <Pencil className="size-4" />
                    </IconButton>
                  </li>
                );
              })}
            </ul>
            {recent.length > 7 && (
              <Button size="sm" variant="ghost" onClick={() => setAll((v) => !v)}>
                {all ? "Tampilkan sedikit" : `Tampilkan semua (${recent.length})`}
              </Button>
            )}
          </>
        ) : (
          <Empty art="chart" title="Belum ada catatan" />
        )}
      </Card>
      <WeightSheet
        open={open}
        entry={entry}
        weights={weights}
        onClose={() => {
          setOpen(false);
          setEntry(null);
        }}
      />
    </div>
  );
}

function SizeTab() {
  const { profile } = useJourney();
  const measurements = useMeasurements();
  const [open, setOpen] = useState(false);
  const [entry, setEntry] = useState<Measurement | null>(null);
  const [part, setPart] = useState<(typeof MEASURES)[number]["key"]>("arm_cm");
  const info = MEASURES.find((m) => m.key === part)!;
  return (
    <Loaded query={measurements}>
      {(rows) => (
        <div className="space-y-4">
          <Card
            title="Ukuran tubuh"
            action={
              <Button size="sm" onClick={() => setOpen(true)}>
                <Plus className="size-4" aria-hidden /> Catat
              </Button>
            }
          >
            <Segmented
              label="Bagian tubuh"
              value={part}
              onChange={setPart}
              options={MEASURES.map((m) => ({ value: m.key, label: m.label }))}
              className="mb-4"
            />
            <div className="grid items-center gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
              <div className="stage flex items-center gap-2 rounded-3xl p-4 md:flex-col">
                <BodyMap
                  part={part}
                  color={info.color}
                  className="h-48 w-36 shrink-0 md:h-60 md:w-full"
                />
                <p className="text-sm font-medium md:text-center" aria-live="polite">
                  <strong className="block text-base">{info.label}</strong>
                  {info.tip}
                </p>
              </div>
              <div className="min-w-0">
                <Chart
                  title={`Lingkar ${info.label.toLowerCase()}`}
                  type="line"
                  unit="cm"
                  rows={rows.map((r) => ({ date: r.log_date, value: r[part] }))}
                  series={[{ key: "value", label: info.label, color: info.color }]}
                  empty={`Catat lingkar ${info.label.toLowerCase()} untuk melihat perubahannya.`}
                />
              </div>
            </div>
          </Card>
          <Card title="Perbandingan">
            <MilestoneTable
              rows={MEASURES.map((m) => ({
                label: m.label,
                format: dec,
                values: MILESTONES.map(
                  (d) =>
                    milestoneRecord(
                      rows.filter((r) => r[m.key] !== null),
                      profile.start_date,
                      d,
                    )?.[m.key] ?? null,
                ),
              }))}
            />
            <p className="mt-2 text-[13px] text-muted">
              Dalam cm, dari catatan terdekat (maksimal selisih 5 hari).
            </p>
          </Card>
          <Card tone="plain" title="Riwayat">
            {rows.length ? (
              <ul className="divide-y">
                {[...rows].reverse().map((r) => (
                  <li key={r.id} className="flex items-center gap-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{formatFull(r.log_date)}</span>
                      <span className="block text-sm text-muted">
                        {MEASURES.filter((m) => r[m.key] !== null)
                          .map((m) => `${m.label} ${dec(r[m.key]!)}`)
                          .join(" · ")}
                      </span>
                    </span>
                    <IconButton
                      label={`Edit ukuran ${formatFull(r.log_date)}`}
                      onClick={() => {
                        setEntry(r);
                        setOpen(true);
                      }}
                    >
                      <Pencil className="size-4" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty
                art="tape"
                title="Belum ada ukuran"
                body="Ukur di hari-hari awal supaya ada pembanding nanti."
              />
            )}
          </Card>
          <MeasurementSheet
            open={open}
            entry={entry}
            measurements={rows}
            onClose={() => {
              setOpen(false);
              setEntry(null);
            }}
          />
        </div>
      )}
    </Loaded>
  );
}

function PhotoImage({ photo, className }: { photo: Photo; className?: string }) {
  const blob = usePhotoBlob(photo.storage_path);
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!blob.data) return;
    const next = URL.createObjectURL(blob.data);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob.data]);
  if (blob.isError)
    return (
      <button
        type="button"
        onClick={() => void blob.refetch()}
        className={`${className} text-sm text-muted`}
      >
        Gagal memuat. Coba lagi
      </button>
    );
  return url && blob.data ? (
    <img
      src={url}
      alt={`Foto ${POSES[photo.pose].toLowerCase()}, ${formatFull(photo.log_date)}`}
      className={`${className} object-cover`}
    />
  ) : (
    <div className={`${className} shimmer`} role="status" aria-label="Memuat foto" />
  );
}

function PhotoTab() {
  const { profile, today } = useJourney();
  const photos = usePhotos();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<Photo | null>(null);
  const [pose, setPose] = useState("front");
  const upload = useWrite(uploadPhoto, {
    touches: ["photos"],
    success: "Foto tersimpan",
    inline: true,
    onSuccess: () => setAdding(false),
  });
  const remove = useWrite(deletePhoto, {
    touches: ["photos"],
    success: "Foto dihapus",
    inline: true,
    onSuccess: () => setRemoving(null),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get("photo");
    const date = zPastDate.safeParse(f.get("date"));
    if (!(file instanceof File) || !file.size) return setError("Pilih satu foto dulu.");
    if (!date.success) return setError(date.error.issues[0].message);
    if (file.size > 25_000_000) return setError("Ukuran foto maksimal 25 MB.");
    setError("");
    upload.mutate({ file, date: date.data, pose: String(f.get("pose")) });
  }

  return (
    <Loaded query={photos}>
      {(rows) => {
        const ofPose = rows.filter((r) => r.pose === pose);
        return (
          <div className="space-y-4">
            <Card
              title="Foto perkembangan"
              action={
                <Button size="sm" onClick={() => setAdding(true)}>
                  <Camera className="size-4" aria-hidden /> Tambah
                </Button>
              }
            >
              <p className="mb-4 flex gap-2 text-sm text-muted sm:max-w-[60ch]">
                <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
                Opsional dan privat. Foto hanya bisa dibuka dari akun Anda, dan data lokasinya
                dihapus sebelum diunggah.
              </p>
              <Segmented
                label="Sudut foto"
                value={pose}
                onChange={setPose}
                options={Object.entries(POSES).map(([value, label]) => ({ value, label }))}
                className="mb-4"
              />
              <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {MILESTONES.map((d) => {
                  const photo = milestoneRecord(ofPose, profile.start_date, d);
                  return (
                    <StaggerItem key={d}>
                      <figure>
                        {photo ? (
                          <PhotoImage
                            photo={photo}
                            className="aspect-[3/4] w-full rounded-3xl bg-sunken shadow-e1"
                          />
                        ) : (
                          <div className="stage flex aspect-[3/4] flex-col items-center justify-end gap-3 overflow-hidden rounded-3xl p-3 text-center text-sm font-medium text-muted">
                            <PoseGuide pose={pose} className="h-[72%] text-brand/25" />
                            {dateOfDay(profile.start_date, d) > today
                              ? `Mulai ${formatShort(dateOfDay(profile.start_date, d))}`
                              : "Belum ada foto"}
                          </div>
                        )}
                        <figcaption className="mt-1.5 text-sm font-semibold">
                          Hari {d}
                          {photo && (
                            <span className="font-normal text-muted">
                              {" "}
                              · {formatShort(photo.log_date)}
                            </span>
                          )}
                        </figcaption>
                      </figure>
                    </StaggerItem>
                  );
                })}
              </Stagger>
            </Card>
            {rows.length > 0 && (
              <Card title="Semua foto">
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                  {[...rows].reverse().map((p) => (
                    <li key={p.id}>
                      <PhotoImage photo={p} className="aspect-[3/4] w-full rounded-2xl bg-sunken" />
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] leading-tight">
                          {POSES[p.pose]}
                          <span className="block text-muted">{formatShort(p.log_date)}</span>
                        </span>
                        <IconButton
                          label={`Hapus foto ${POSES[p.pose].toLowerCase()} ${formatShort(p.log_date)}`}
                          onClick={() => setRemoving(p)}
                        >
                          <Trash2 className="size-4" />
                        </IconButton>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <Sheet open={adding} onClose={() => setAdding(false)} title="Tambah foto">
              <form onSubmit={submit} noValidate className="space-y-4">
                <Field
                  label="Foto"
                  name="photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="[&_input]:py-2.5"
                  hint="Cahaya, jarak, dan posisi yang sama membuat perbandingan lebih jujur."
                />
                <div className="grid grid-cols-2 gap-3">
                  <Select label="Sudut" name="pose" defaultValue={pose}>
                    {Object.entries(POSES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </Select>
                  <Field
                    label="Tanggal"
                    name="date"
                    type="date"
                    defaultValue={todayISO()}
                    max={todayISO()}
                  />
                </div>
                <FormError
                  error={
                    error ||
                    (upload.error instanceof PhotoError
                      ? upload.error.message
                      : upload.error && friendlyError(upload.error))
                  }
                />
                <Button type="submit" className="w-full" busy={upload.isPending}>
                  Simpan foto
                </Button>
              </form>
            </Sheet>
            <Confirm
              open={removing !== null}
              onClose={() => setRemoving(null)}
              onConfirm={() => removing && remove.mutate(removing)}
              busy={remove.isPending}
              title="Hapus foto ini?"
              body="Berkas foto dihapus permanen dan tidak bisa dikembalikan."
            />
          </div>
        );
      }}
    </Loaded>
  );
}

export default function ProgressPage() {
  const [params, setParams] = useSearchParams();
  const { weights, profile } = useJourney();
  const raw = params.get("tab");
  const tab: Tab = raw === "size" || raw === "photo" ? raw : "weight";
  return (
    <div>
      <PageHeader
        title="Progress"
        subtitle={`${weights.length} kali ditimbang sejak ${formatFull(profile.start_date)}`}
        action={
          <Link
            to="/report"
            className="press inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border bg-card px-3.5 text-sm font-semibold shadow-e1"
          >
            <FileText className="size-4" aria-hidden /> Laporan
          </Link>
        }
      />
      <Segmented
        label="Bagian progres"
        value={tab}
        onChange={(t) => setParams(t === "weight" ? {} : { tab: t }, { replace: true })}
        options={[
          { value: "weight", label: "Berat" },
          { value: "size", label: "Ukuran" },
          { value: "photo", label: "Foto" },
        ]}
        className="relative z-10 mb-4 border border-line/60 bg-glass! shadow-e1! backdrop-blur-lg lg:mx-7"
      />
      {tab === "weight" ? <WeightTab /> : tab === "size" ? <SizeTab /> : <PhotoTab />}
    </div>
  );
}
