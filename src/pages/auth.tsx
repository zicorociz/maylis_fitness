import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { TerraceScene } from "@/components/art/terrace-scene";
import { StaggerItem, Stagger } from "@/components/motion";
import { Logo } from "@/components/shell";
import { Button, Field, FormError } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { friendlyError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

type Mode = "login" | "signup" | "forgot";
const COPY: Record<Mode, { title: string; body: string; action: string }> = {
  login: { title: "Masuk", body: "Lanjutkan perjalanan 90 hari Anda.", action: "Masuk" },
  signup: {
    title: "Buat akun Anda",
    body: "Aplikasi ini hanya menerima satu akun. Setelah terdaftar, pendaftaran tertutup otomatis.",
    action: "Buat akun",
  },
  forgot: {
    title: "Lupa kata sandi",
    body: "Kami kirim tautan untuk membuat kata sandi baru.",
    action: "Kirim tautan",
  },
};

function Frame({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-dvh bg-card lg:grid-cols-[minmax(0,1.25fr)_minmax(420px,1fr)]">
      {/* Pejalan menempuh 90 hari dan sawah menguning di belakangnya: isi aplikasi dalam satu gambar. */}
      <TerraceScene
        day={90}
        from={1}
        duration={13}
        layout="tall"
        lift={28}
        className="h-[44dvh] min-h-80 lg:h-auto"
      >
        <div className="scene-text relative p-5 pt-[max(1.25rem,env(safe-area-inset-top))] lg:p-10">
          <Logo />
          <p className="mt-5 hidden max-w-[11ch] text-6xl leading-[1.02] font-extrabold tracking-tighter text-balance lg:block">
            Perjalanan tubuh 90 hari
          </p>
        </div>
      </TerraceScene>
      <div className="relative z-10 -mt-8 flex flex-col rounded-t-[32px] bg-card px-5 pt-8 pb-10 shadow-e2 lg:mt-0 lg:justify-center lg:rounded-none lg:px-14">
        <Stagger className="mx-auto w-full max-w-md">
          <StaggerItem>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-2 mb-7 text-muted">{body}</p>
          </StaggerItem>
          <StaggerItem>{children}</StaggerItem>
        </Stagger>
      </div>
    </main>
  );
}

export function AuthPage() {
  const open = useQuery({
    queryKey: ["signup-open"],
    queryFn: async () => (await supabase.rpc("signup_open")).data === true,
  });
  const [chosen, setMode] = useState<Mode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const mode: Mode = chosen ?? (open.data ? "signup" : "login");
  const copy = COPY[mode];

  const go = (next: Mode) => {
    setMode(next);
    setError("");
    setSent("");
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password") ?? "");
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Masukkan alamat email yang benar.");
    if (mode === "signup" && password.length < 8) return setError("Kata sandi minimal 8 karakter.");
    if (mode === "login" && !password) return setError("Kata sandi wajib diisi.");
    setBusy(true);
    try {
      if (mode === "login") {
        const r = await supabase.auth.signInWithPassword({ email, password });
        if (r.error) throw r.error;
      } else if (mode === "signup") {
        const r = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: location.origin },
        });
        if (r.error) throw r.error;
        if (!r.data.session)
          setSent("Akun dibuat. Buka tautan konfirmasi di email Anda, lalu masuk.");
      } else {
        const r = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
        if (r.error) throw r.error;
        setSent("Jika email itu terdaftar, tautan pengaturan ulang sudah dikirim.");
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame title={copy.title} body={copy.body}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Email" name="email" type="email" autoComplete="email" inputMode="email" />
        {mode !== "forgot" && (
          <Field
            label="Kata sandi"
            name="password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            hint={mode === "signup" ? "Minimal 8 karakter." : undefined}
          />
        )}
        <FormError error={error} />
        {sent && (
          <p role="status" className="rounded-xl bg-brand-soft px-3.5 py-3 text-sm text-brand-ink">
            {sent}
          </p>
        )}
        <Button type="submit" busy={busy} className="w-full">
          {copy.action}
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap justify-between gap-x-4 text-sm font-semibold text-brand-ink">
        {mode === "login" ? (
          <>
            <button type="button" className="min-h-11" onClick={() => go("forgot")}>
              Lupa kata sandi?
            </button>
            {open.data && (
              <button type="button" className="min-h-11" onClick={() => go("signup")}>
                Buat akun
              </button>
            )}
          </>
        ) : (
          <button type="button" className="min-h-11" onClick={() => go("login")}>
            Kembali ke halaman masuk
          </button>
        )}
      </div>
    </Frame>
  );
}

export function NewPasswordPage() {
  const { endRecovery } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    if (password.length < 8) return setError("Kata sandi minimal 8 karakter.");
    setBusy(true);
    const { error: failed } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (failed) return setError(friendlyError(failed));
    toast.success("Kata sandi baru tersimpan");
    endRecovery();
  }
  return (
    <Frame
      title="Kata sandi baru"
      body="Pilih kata sandi yang belum pernah dipakai di tempat lain."
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field
          label="Kata sandi baru"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="Minimal 8 karakter."
        />
        <FormError error={error} />
        <Button type="submit" busy={busy} className="w-full">
          Simpan kata sandi
        </Button>
      </form>
    </Frame>
  );
}
