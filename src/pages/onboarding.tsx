import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { z } from "zod";
import { TerraceScene } from "@/components/art/terrace-scene";
import { Reveal } from "@/components/motion";
import { Button, ErrorState, Field, FormError, PageSkeleton, Select } from "@/components/ui";
import { must, useProfile, useWrite } from "@/lib/api";
import { addDays, todayISO } from "@/lib/dates";
import { dec, parseNumber } from "@/lib/format";
import { readForm, zNumber, zText, type FormErrors } from "@/lib/forms";
import { supabase } from "@/lib/supabase";

export const targetsAscending = (v: { target_1: number; target_2: number; target_long: number }) =>
  v.target_1 <= v.target_2 && v.target_2 <= v.target_long;

const schema = z
  .object({
    name: zText("Nama panggilan", 60),
    sex: z.enum(["male", "female"]),
    age: zNumber("Usia", 13, 100, { integer: true }),
    height: zNumber("Tinggi badan", 100, 230),
    weight: zNumber("Berat badan", 25, 250),
    start: z.iso.date("Tanggal mulai wajib diisi."),
    target_1: zNumber("Target awal", 25, 250),
    target_2: zNumber("Target berikutnya", 25, 250),
    target_long: zNumber("Target jangka panjang", 25, 250),
  })
  .refine(targetsAscending, {
    path: ["target_long"],
    message: "Urutkan target dari yang terkecil ke terbesar.",
  })
  .refine((v) => v.start <= todayISO() && v.start >= addDays(todayISO(), -89), {
    path: ["start"],
    message: "Pilih hari ini atau tanggal dalam 90 hari terakhir.",
  });

export function OnboardingPage() {
  const profile = useProfile();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<FormErrors>({});
  const [weight, setWeight] = useState("");
  const save = useWrite(
    async (v: z.output<typeof schema>) =>
      must(
        supabase.rpc("complete_onboarding", {
          p_display_name: v.name,
          p_sex: v.sex,
          p_age: v.age,
          p_height_cm: v.height,
          p_weight_kg: v.weight,
          p_start_date: v.start,
          p_target_1_kg: v.target_1,
          p_target_2_kg: v.target_2,
          p_target_long_kg: v.target_long,
        }),
      ),
    {
      touches: ["profile", "weights", "days"],
      inline: true,
      onSuccess: () => navigate("/", { replace: true }),
    },
  );

  if (profile.data?.onboarded_at) return <Navigate to="/" replace />;
  if (profile.isError)
    return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />;
  if (!profile.data)
    return (
      <div className="mx-auto max-w-lg p-6">
        <PageSkeleton />
      </div>
    );

  const w = parseNumber(weight);
  const suggest = (add: number) => (w && w >= 25 && w <= 240 ? dec(w + add) : "");

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = readForm(schema, e.currentTarget);
    setErrors(r.errors ?? {});
    if (r.data) save.mutate(r.data);
  }

  return (
    <main className="mx-auto max-w-2xl pb-10 sm:px-5 sm:pt-6">
      <TerraceScene day={1} from={1} lift={56} className="h-80 sm:h-96 sm:rounded-[32px]">
        <div className="scene-text relative p-5 pt-[max(1.5rem,env(safe-area-inset-top))] sm:p-8">
          <h1 className="max-w-[12ch] text-4xl leading-[1.05] font-extrabold tracking-tight">
            Kondisi awal Anda
          </h1>
          <p className="scene-text-soft mt-2 max-w-[34ch] text-sm font-medium">
            Titik nol untuk mengukur 90 hari ke depan. Semuanya bisa diubah nanti di Profile.
          </p>
        </div>
      </TerraceScene>
      <Reveal className="relative z-10 -mt-14 rounded-[32px] border border-line/60 bg-card p-5 shadow-e2 sm:mx-6 sm:p-7">
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field label="Nama panggilan" name="name" autoComplete="given-name" error={errors.name} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Jenis kelamin" name="sex" defaultValue="male">
              <option value="male">Laki-laki</option>
              <option value="female">Perempuan</option>
            </Select>
            <Field label="Usia" name="age" inputMode="numeric" suffix="tahun" error={errors.age} />
            <Field
              label="Tinggi badan"
              name="height"
              inputMode="decimal"
              suffix="cm"
              error={errors.height}
            />
            <Field
              label="Berat badan"
              name="weight"
              inputMode="decimal"
              suffix="kg"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              error={errors.weight}
            />
          </div>
          <Field
            label="Tanggal mulai program"
            name="start"
            type="date"
            defaultValue={todayISO()}
            max={todayISO()}
            min={addDays(todayISO(), -89)}
            error={errors.start}
          />
          <fieldset className="rounded-3xl bg-sunken p-4">
            <legend className="px-1 font-bold">Target berat badan</legend>
            <p className="mb-3 text-sm text-muted">
              Disarankan dari berat awal: +2, +4, dan +7 kg. Naik 0,1–0,25 kg per minggu sudah
              bagus, jadi target bisa melewati 90 hari.
            </p>
            <div key={suggest(0)} className="grid gap-3 sm:grid-cols-3">
              <Field
                label="Awal"
                name="target_1"
                inputMode="decimal"
                suffix="kg"
                defaultValue={suggest(2)}
                error={errors.target_1}
              />
              <Field
                label="Berikutnya"
                name="target_2"
                inputMode="decimal"
                suffix="kg"
                defaultValue={suggest(4)}
                error={errors.target_2}
              />
              <Field
                label="Jangka panjang"
                name="target_long"
                inputMode="decimal"
                suffix="kg"
                defaultValue={suggest(7)}
                error={errors.target_long}
              />
            </div>
          </fieldset>
          <p className="text-[13px] text-muted">
            Program ini berfokus pada kesehatan dan komposisi tubuh, bukan menambah tinggi badan.
            Aplikasi ini bukan pengganti nasihat dokter atau ahli gizi.
          </p>
          <FormError error={save.error} />
          <Button type="submit" busy={save.isPending} className="w-full">
            Mulai 90 hari
          </Button>
        </form>
      </Reveal>
    </main>
  );
}
