import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { must, useWrite, type Measurement, type Weight } from "@/lib/api";
import { todayISO, type ISODate } from "@/lib/dates";
import { dec, kg } from "@/lib/format";
import { readForm, zNumber, zOptionalNumber, type FormErrors } from "@/lib/forms";
import { supabase } from "@/lib/supabase";
import { Button, Field, FormError, Sheet } from "./ui";

export const zPastDate = z.iso
  .date("Tanggal wajib diisi.")
  .refine((d) => d <= todayISO(), "Tanggal tidak boleh di masa depan.");
const note = z.string().trim().max(300, "Catatan maksimal 300 karakter.");

const weightSchema = z.object({ date: zPastDate, weight: zNumber("Berat badan", 25, 250), note });

export function WeightSheet({
  open,
  onClose,
  entry,
  weights,
}: {
  open: boolean;
  onClose: () => void;
  entry?: Weight | null;
  weights: Weight[];
}) {
  const [errors, setErrors] = useState<FormErrors>({});
  const [date, setDate] = useState<ISODate | null>(null);
  const current = date ?? entry?.log_date ?? todayISO();
  const existing = weights.find((w) => w.log_date === current);
  const close = () => {
    setDate(null);
    setErrors({});
    onClose();
  };
  const save = useWrite(
    async (v: z.output<typeof weightSchema>) => {
      await must(
        supabase
          .from("weight_logs")
          .upsert(
            { log_date: v.date, weight_kg: v.weight, note: v.note },
            { onConflict: "user_id,log_date" },
          ),
      );
      // Tanggal catatan dipindah: baris lama dihapus setelah yang baru aman tersimpan.
      if (entry && entry.log_date !== v.date)
        await must(supabase.from("weight_logs").delete().eq("id", entry.id));
    },
    { touches: ["weights"], success: "Berat badan tersimpan", inline: true, onSuccess: close },
  );
  const remove = useWrite(
    async (id: string) => must(supabase.from("weight_logs").delete().eq("id", id)),
    { touches: ["weights"], success: "Catatan dihapus", inline: true, onSuccess: close },
  );
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = readForm(weightSchema, e.currentTarget);
    setErrors(r.errors ?? {});
    if (r.data) save.mutate(r.data);
  }
  return (
    <Sheet open={open} onClose={close} title={entry ? "Edit berat badan" : "Catat berat badan"}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="text-sm text-muted">
          Paling konsisten di pagi hari, setelah ke toilet dan sebelum makan.
        </p>
        <Field
          label="Berat badan"
          name="weight"
          inputMode="decimal"
          suffix="kg"
          autoFocus
          key={entry?.id ?? existing?.id ?? "new"}
          defaultValue={entry ? kg(entry.weight_kg) : existing ? kg(existing.weight_kg) : ""}
          placeholder={weights.length ? kg(weights.at(-1)!.weight_kg) : ""}
          error={errors.weight}
        />
        <Field
          label="Tanggal"
          name="date"
          type="date"
          max={todayISO()}
          value={current}
          onChange={(e) => setDate(e.target.value)}
          error={errors.date}
          hint={
            existing && existing.id !== entry?.id
              ? "Tanggal ini sudah punya catatan. Menyimpan akan menggantinya."
              : undefined
          }
        />
        <Field
          label="Catatan (opsional)"
          name="note"
          maxLength={300}
          defaultValue={entry?.note}
          error={errors.note}
        />
        <FormError error={save.error ?? remove.error} />
        <div className="flex gap-2">
          {entry && (
            <Button
              variant="danger"
              busy={remove.isPending}
              onClick={() => remove.mutate(entry.id)}
            >
              <Trash2 className="size-4" aria-hidden /> Hapus
            </Button>
          )}
          <Button type="submit" busy={save.isPending} className="flex-1">
            Simpan
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export const MEASURES = [
  {
    key: "arm_cm",
    label: "Lengan",
    tip: "Bagian terbesar lengan atas, rileks.",
    min: 10,
    max: 200,
    color: "var(--c-1)",
  },
  {
    key: "chest_cm",
    label: "Dada",
    tip: "Setinggi puting, setelah buang napas.",
    min: 30,
    max: 250,
    color: "var(--c-2)",
  },
  {
    key: "waist_cm",
    label: "Pinggang",
    tip: "Setinggi pusar, perut rileks.",
    min: 30,
    max: 250,
    color: "var(--c-3)",
  },
  {
    key: "thigh_cm",
    label: "Paha",
    tip: "Bagian terbesar paha atas.",
    min: 15,
    max: 200,
    color: "var(--c-4)",
  },
  {
    key: "calf_cm",
    label: "Betis",
    tip: "Bagian terbesar betis, berdiri tegak.",
    min: 10,
    max: 150,
    color: "var(--c-5)",
  },
] as const;
export type MeasureKey = (typeof MEASURES)[number]["key"];

const measureSchema = z
  .object({
    date: zPastDate,
    note,
    arm_cm: zOptionalNumber("Lengan", 10, 200),
    chest_cm: zOptionalNumber("Dada", 30, 250),
    waist_cm: zOptionalNumber("Pinggang", 30, 250),
    thigh_cm: zOptionalNumber("Paha", 15, 200),
    calf_cm: zOptionalNumber("Betis", 10, 150),
  })
  .refine((v) => MEASURES.some((m) => v[m.key] !== null), {
    path: ["form"],
    message: "Isi minimal satu ukuran.",
  });

export function MeasurementSheet({
  open,
  onClose,
  entry,
  measurements,
}: {
  open: boolean;
  onClose: () => void;
  entry?: Measurement | null;
  measurements: Measurement[];
}) {
  const [errors, setErrors] = useState<FormErrors>({});
  const [date, setDate] = useState<ISODate | null>(null);
  const current = date ?? entry?.log_date ?? todayISO();
  const existing = measurements.find((m) => m.log_date === current);
  const source = entry ?? existing;
  const close = () => {
    setDate(null);
    setErrors({});
    onClose();
  };
  const save = useWrite(
    async ({ date: log_date, ...v }: z.output<typeof measureSchema>) => {
      await must(
        supabase
          .from("body_measurements")
          .upsert({ log_date, ...v }, { onConflict: "user_id,log_date" }),
      );
      if (entry && entry.log_date !== log_date)
        await must(supabase.from("body_measurements").delete().eq("id", entry.id));
    },
    { touches: ["measurements"], success: "Ukuran tersimpan", inline: true, onSuccess: close },
  );
  const remove = useWrite(
    async (id: string) => must(supabase.from("body_measurements").delete().eq("id", id)),
    { touches: ["measurements"], success: "Catatan dihapus", inline: true, onSuccess: close },
  );
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = readForm(measureSchema, e.currentTarget);
    setErrors(r.errors ?? {});
    if (r.data) save.mutate(r.data);
  }
  return (
    <Sheet open={open} onClose={close} title={entry ? "Edit ukuran tubuh" : "Catat ukuran tubuh"}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="text-sm text-muted">
          Cukup sekali dalam 2–4 minggu. Isi yang sempat diukur saja.
        </p>
        <Field
          label="Tanggal"
          name="date"
          type="date"
          max={todayISO()}
          value={current}
          onChange={(e) => setDate(e.target.value)}
          error={errors.date}
        />
        <div key={source?.id ?? "new"} className="grid grid-cols-2 gap-3">
          {MEASURES.map((m) => (
            <Field
              key={m.key}
              label={m.label}
              name={m.key}
              inputMode="decimal"
              suffix="cm"
              hint={m.tip}
              defaultValue={source?.[m.key] != null ? dec(source[m.key]!) : ""}
              error={errors[m.key]}
            />
          ))}
        </div>
        <Field
          label="Catatan (opsional)"
          name="note"
          maxLength={300}
          defaultValue={source?.note}
          error={errors.note}
        />
        <FormError error={errors.form ?? save.error ?? remove.error} />
        <div className="flex gap-2">
          {entry && (
            <Button
              variant="danger"
              busy={remove.isPending}
              onClick={() => remove.mutate(entry.id)}
            >
              <Trash2 className="size-4" aria-hidden /> Hapus
            </Button>
          )}
          <Button type="submit" busy={save.isPending} className="flex-1">
            Simpan
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
