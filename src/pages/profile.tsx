import {
  Bell,
  CalendarRange,
  ChevronRight,
  Download,
  ListChecks,
  LogOut,
  UtensilsCrossed,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import {
  Button,
  Card,
  Confirm,
  Field,
  FormError,
  PageHeader,
  Segmented,
  Select,
  Sheet,
} from "@/components/ui";
import { useUpdateProfile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { bmi, bmiLabel } from "@/lib/body";
import { formatFull, todayISO } from "@/lib/dates";
import { friendlyError } from "@/lib/errors";
import { exportAll } from "@/lib/export";
import { dec, kg, liters, num, rupiah } from "@/lib/format";
import { readForm, zNumber, zText, type FormErrors } from "@/lib/forms";
import { useJourney } from "@/lib/journey";
import { supabase } from "@/lib/supabase";
import { applyTheme, getTheme, type ThemeChoice } from "@/lib/theme";
import { targetsAscending } from "./onboarding";

const bodySchema = z
  .object({
    display_name: zText("Nama panggilan", 60),
    sex: z.enum(["male", "female"]),
    age: zNumber("Usia", 13, 100, { integer: true }),
    height_cm: zNumber("Tinggi badan", 100, 230),
    start_weight_kg: zNumber("Berat awal", 25, 250),
    start_date: z.iso.date("Tanggal mulai wajib diisi."),
    target_1: zNumber("Target awal", 25, 250),
    target_2: zNumber("Target berikutnya", 25, 250),
    target_long: zNumber("Target jangka panjang", 25, 250),
  })
  .refine(targetsAscending, {
    path: ["target_long"],
    message: "Urutkan target dari yang terkecil ke terbesar.",
  })
  .refine((v) => v.start_date <= todayISO(), {
    path: ["start_date"],
    message: "Tanggal mulai tidak boleh di masa depan.",
  });

const targetSchema = z
  .object({
    kcal_min: zNumber("Kalori minimum", 1000, 6000, { integer: true }),
    kcal_max: zNumber("Kalori maksimum", 1000, 6000, { integer: true }),
    protein_min: zNumber("Protein minimum", 20, 300, { integer: true }),
    protein_max: zNumber("Protein maksimum", 20, 300, { integer: true }),
    water_target_ml: zNumber("Air", 500, 6000, { integer: true }),
    food_budget_min: zNumber("Budget minimum", 0, 10_000_000, { integer: true }),
    food_budget_max: zNumber("Budget maksimum", 0, 10_000_000, { integer: true }),
  })
  .refine((v) => v.kcal_max >= v.kcal_min, {
    path: ["kcal_max"],
    message: "Harus sama atau di atas minimum.",
  })
  .refine((v) => v.protein_max >= v.protein_min, {
    path: ["protein_max"],
    message: "Harus sama atau di atas minimum.",
  })
  .refine((v) => v.food_budget_max >= v.food_budget_min, {
    path: ["food_budget_max"],
    message: "Harus sama atau di atas minimum.",
  });

function BodySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile: p } = useJourney();
  const [errors, setErrors] = useState<FormErrors>({});
  const save = useUpdateProfile("Profil tersimpan", onClose);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = readForm(bodySchema, e.currentTarget);
    setErrors(r.errors ?? {});
    if (!r.data) return;
    const { target_1, target_2, target_long, ...rest } = r.data;
    save.mutate({
      ...rest,
      target_1_kg: target_1,
      target_2_kg: target_2,
      target_long_kg: target_long,
    });
  }
  return (
    <Sheet open={open} onClose={onClose} title="Data tubuh dan target berat">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field
          label="Nama panggilan"
          name="display_name"
          defaultValue={p.display_name}
          error={errors.display_name}
        />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Jenis kelamin" name="sex" defaultValue={p.sex}>
            <option value="male">Laki-laki</option>
            <option value="female">Perempuan</option>
          </Select>
          <Field
            label="Usia"
            name="age"
            inputMode="numeric"
            suffix="tahun"
            defaultValue={p.age}
            error={errors.age}
          />
          <Field
            label="Tinggi"
            name="height_cm"
            inputMode="decimal"
            suffix="cm"
            defaultValue={dec(p.height_cm)}
            error={errors.height_cm}
          />
          <Field
            label="Berat awal"
            name="start_weight_kg"
            inputMode="decimal"
            suffix="kg"
            defaultValue={dec(p.start_weight_kg)}
            error={errors.start_weight_kg}
          />
          <Field
            label="Target awal"
            name="target_1"
            inputMode="decimal"
            suffix="kg"
            defaultValue={dec(p.target_1_kg)}
            error={errors.target_1}
          />
          <Field
            label="Target berikutnya"
            name="target_2"
            inputMode="decimal"
            suffix="kg"
            defaultValue={dec(p.target_2_kg)}
            error={errors.target_2}
          />
        </div>
        <Field
          label="Target jangka panjang"
          name="target_long"
          inputMode="decimal"
          suffix="kg"
          hint="Tinjau lagi sesuai perkembangan tubuh, bukan angka yang wajib dicapai."
          defaultValue={dec(p.target_long_kg)}
          error={errors.target_long}
        />
        <Field
          label="Tanggal mulai program"
          name="start_date"
          type="date"
          max={todayISO()}
          defaultValue={p.start_date}
          hint="Mengubahnya menggeser hitungan hari dan rotasi latihan. Catatan tidak terhapus."
          error={errors.start_date}
        />
        <FormError error={save.error} />
        <Button type="submit" className="w-full" busy={save.isPending}>
          Simpan
        </Button>
      </form>
    </Sheet>
  );
}

function TargetSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile: p, today } = useJourney();
  const [errors, setErrors] = useState<FormErrors>({});
  const save = useUpdateProfile("Target harian tersimpan", onClose);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = readForm(targetSchema, e.currentTarget);
    setErrors(r.errors ?? {});
    if (r.data)
      save.mutate({
        ...r.data,
        ...(r.data.kcal_min > p.kcal_min ? { kcal_adjusted_on: today } : {}),
      });
  }
  const field = (name: keyof z.output<typeof targetSchema>, label: string, suffix: string) => (
    <Field
      label={label}
      name={name}
      inputMode="numeric"
      suffix={suffix}
      defaultValue={p[name]}
      error={errors[name]}
    />
  );
  return (
    <Sheet open={open} onClose={onClose} title="Target harian">
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {field("kcal_min", "Kalori minimum", "kkal")}
          {field("kcal_max", "Kalori maksimum", "kkal")}
          {field("protein_min", "Protein minimum", "g")}
          {field("protein_max", "Protein maksimum", "g")}
          {field("food_budget_min", "Budget minimum", "Rp")}
          {field("food_budget_max", "Budget maksimum", "Rp")}
        </div>
        {field("water_target_ml", "Air per hari", "ml")}
        <p className="text-[13px] text-muted">
          Tambah air saat cuaca panas atau aktivitas lebih berat.
        </p>
        <FormError error={save.error} />
        <Button type="submit" className="w-full" busy={save.isPending}>
          Simpan
        </Button>
      </form>
    </Sheet>
  );
}

function PasswordSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("next"));
    if (password.length < 8) return setError("Kata sandi baru minimal 8 karakter.");
    setBusy(true);
    setError("");
    // Verifikasi kata sandi lama dulu, supaya ponsel yang tertinggal terbuka tidak cukup untuk mengambil alih akun.
    const check = await supabase.auth.signInWithPassword({
      email: session!.user.email!,
      password: String(f.get("current")),
    });
    const result = check.error ?? (await supabase.auth.updateUser({ password })).error;
    setBusy(false);
    if (check.error) return setError("Kata sandi saat ini salah.");
    if (result) return setError(friendlyError(result));
    toast.success("Kata sandi diganti");
    onClose();
  }
  return (
    <Sheet open={open} onClose={onClose} title="Ganti kata sandi">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field
          label="Kata sandi saat ini"
          name="current"
          type="password"
          autoComplete="current-password"
        />
        <Field
          label="Kata sandi baru"
          name="next"
          type="password"
          autoComplete="new-password"
          hint="Minimal 8 karakter."
        />
        <FormError error={error} />
        <Button type="submit" className="w-full" busy={busy}>
          Simpan
        </Button>
      </form>
    </Sheet>
  );
}

function Rows({ items }: { items: [string, string][] }) {
  return (
    <dl className="divide-y text-sm">
      {items.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 py-2.5">
          <dt className="text-muted">{k}</dt>
          <dd className="text-right font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const LINKS = [
  { to: "/program", label: "Program 90 hari", icon: CalendarRange, bg: "#ffe7a6", ink: "#6b4800" },
  { to: "/habits", label: "Riwayat kebiasaan", icon: ListChecks, bg: "#c9ecd8", ink: "#0b5c42" },
  { to: "/reminders", label: "Pengingat", icon: Bell, bg: "#cfe4fb", ink: "#1c4f96" },
  {
    to: "/nutrition/foods",
    label: "Database makanan",
    icon: UtensilsCrossed,
    bg: "#fbd9c4",
    ink: "#8f3d12",
  },
];

/** Inisial di dalam cincin 90 hari. */
const Avatar = ({ name, day }: { name: string; day: number }) => (
  <svg viewBox="0 0 160 160" className="w-36 overflow-visible sm:w-48" aria-hidden>
    <circle cx="80" cy="84" r="62" fill="#06231a" opacity=".16" />
    <circle cx="80" cy="78" r="66" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="9" />
    <circle
      cx="80"
      cy="78"
      r="66"
      fill="none"
      stroke="#e8b13a"
      strokeWidth="9"
      strokeLinecap="round"
      pathLength={100}
      strokeDasharray={`${Math.min(100, Math.max(1, (day / 90) * 100))} 100`}
      transform="rotate(-90 80 78)"
      className="ring-draw"
    />
    <circle cx="80" cy="78" r="54" fill="var(--brand)" />
    <path d="M27 92C48 78 74 98 100 86 116 79 126 80 133 84A54 54 0 0 1 27 92Z" fill="#1c9368" />
    <path d="M31 106C52 94 84 112 129 98A54 54 0 0 1 31 106Z" fill="#07523a" />
    <text x="80" y="95" textAnchor="middle" fontSize="50" fontWeight="800" fill="#fff">
      {name.trim().charAt(0).toUpperCase()}
    </text>
  </svg>
);

export default function ProfilePage() {
  const { profile: p, latestWeight, day } = useJourney();
  const { session } = useAuth();
  const [sheet, setSheet] = useState<"body" | "target" | "password" | "logout" | null>(null);
  const [theme, setTheme] = useState<ThemeChoice>(getTheme);
  const [exporting, setExporting] = useState(false);
  const close = () => setSheet(null);
  const index = bmi(latestWeight, p.height_cm);

  async function download() {
    setExporting(true);
    try {
      const url = URL.createObjectURL(await exportAll());
      const a = document.createElement("a");
      a.href = url;
      a.download = `mybody-journey-${todayISO()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(friendlyError(error).replace(" dan data belum tersimpan", ""));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Profile"
        subtitle={session?.user.email}
        art={<Avatar name={p.display_name} day={day} />}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2">
        <Card
          title="Tubuh dan target"
          action={
            <Button size="sm" variant="ghost" onClick={() => setSheet("body")}>
              Edit
            </Button>
          }
        >
          <Rows
            items={[
              ["Usia", `${p.age} tahun`],
              ["Tinggi", `${dec(p.height_cm)} cm`],
              ["Berat awal", `${kg(p.start_weight_kg)} kg`],
              [
                "Target berat",
                `${dec(p.target_1_kg)} → ${dec(p.target_2_kg)} → ${dec(p.target_long_kg)} kg`,
              ],
              ["Mulai program", formatFull(p.start_date)],
              ["IMT saat ini", `${dec(index)} · ${bmiLabel(index)}`],
            ]}
          />
          <p className="mt-2 text-[13px] text-muted">
            IMT hanya gambaran umum dan tidak membedakan otot dari lemak. Konsultasikan ke dokter
            atau ahli gizi bila ragu.
          </p>
        </Card>
        <Card
          title="Target harian"
          action={
            <Button size="sm" variant="ghost" onClick={() => setSheet("target")}>
              Edit
            </Button>
          }
        >
          <Rows
            items={[
              ["Kalori", `${num(p.kcal_min)}–${num(p.kcal_max)} kkal`],
              ["Protein", `${p.protein_min}–${p.protein_max} g`],
              ["Air", `${liters(p.water_target_ml)} L`],
              ["Budget tambahan makanan", `${rupiah(p.food_budget_min)}–${num(p.food_budget_max)}`],
            ]}
          />
        </Card>
        <Card>
          <ul className="divide-y">
            {LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="group flex min-h-16 items-center gap-3.5 font-semibold">
                  <span
                    className="grid size-11 place-items-center rounded-2xl transition-transform duration-300 group-hover:scale-108 group-hover:-rotate-6"
                    style={{ background: l.bg, color: l.ink }}
                  >
                    <l.icon className="size-5" aria-hidden />
                  </span>
                  <span className="flex-1">{l.label}</span>
                  <ChevronRight
                    className="size-4 text-muted transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Aplikasi dan akun">
          <p className="mb-1.5 text-sm font-semibold">Tampilan</p>
          <Segmented
            label="Tampilan"
            value={theme}
            onChange={(t) => {
              setTheme(t);
              applyTheme(t);
            }}
            options={[
              { value: "system", label: "Sistem" },
              { value: "light", label: "Terang" },
              { value: "dark", label: "Gelap" },
            ]}
          />
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button size="sm" variant="outline" busy={exporting} onClick={() => void download()}>
              <Download className="size-4" aria-hidden /> Unduh data saya
            </Button>
            <Button size="sm" variant="outline" onClick={() => setSheet("password")}>
              Ganti kata sandi
            </Button>
            <Button
              size="sm"
              variant="danger"
              className="sm:col-span-2"
              onClick={() => setSheet("logout")}
            >
              <LogOut className="size-4" aria-hidden /> Keluar
            </Button>
          </div>
        </Card>
      </div>
      <BodySheet open={sheet === "body"} onClose={close} />
      <TargetSheet open={sheet === "target"} onClose={close} />
      <PasswordSheet open={sheet === "password"} onClose={close} />
      <Confirm
        open={sheet === "logout"}
        onClose={close}
        onConfirm={() => void supabase.auth.signOut({ scope: "local" })}
        title="Keluar dari perangkat ini?"
        body="Semua catatan tetap tersimpan dan bisa dibuka lagi setelah masuk."
        action="Keluar"
      />
    </div>
  );
}
