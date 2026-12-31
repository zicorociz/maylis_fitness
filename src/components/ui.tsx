import { ChevronLeft, ChevronRight, Loader2, Minus, Plus, X } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import * as m from "motion/react-m";
import { addDays, formatLong, relativeDay, type ISODate } from "@/lib/dates";
import { friendlyError } from "@/lib/errors";
import { clamp, dec, parseNumber } from "@/lib/format";
import { DUR, EASE_OUT } from "@/lib/motion";
import { EmptyArt, type EmptyKind } from "./art/empty-art";

export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");

const BUTTON = {
  primary:
    "bg-linear-to-b from-[color-mix(in_oklab,var(--brand),var(--brand-lit)_55%)] to-brand text-on-brand shadow-brand hover:brightness-110",
  soft: "bg-brand-soft text-brand-ink hover:brightness-95 dark:hover:brightness-125",
  outline: "border bg-card text-ink shadow-e1 hover:border-brand-ink/40 hover:text-brand-ink",
  ghost: "text-muted hover:bg-sunken hover:text-ink",
  danger: "bg-danger-soft text-danger hover:brightness-95 dark:hover:brightness-125",
};

export function Button({
  variant = "primary",
  size = "md",
  busy,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON;
  size?: "sm" | "md";
  busy?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      className={cx(
        "press inline-flex items-center justify-center gap-2 rounded-2xl font-semibold disabled:opacity-55",
        size === "md" ? "min-h-12 px-5 text-[15px]" : "min-h-11 px-3.5 text-sm",
        BUTTON[variant],
        className,
      )}
      {...props}
    >
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "press grid size-11 shrink-0 place-items-center rounded-2xl text-muted hover:bg-sunken hover:text-ink disabled:opacity-40",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

const CARD = {
  /** Isi utama: terangkat dari latar. */
  raised: "rounded-3xl border border-line/70 bg-card p-4 shadow-e1 sm:p-5",
  /** Yang paling penting di halaman, atau yang menumpang di atas pemandangan. */
  high: "rounded-[28px] border border-line/50 bg-card p-5 shadow-e2 sm:p-6",
  /** Daftar panjang dan pendukung: tanpa kotak, hanya judul. */
  plain: "px-1 pt-3",
};

export function Card({
  title,
  action,
  tone = "raised",
  delay = 0,
  className,
  children,
}: {
  title?: ReactNode;
  action?: ReactNode;
  tone?: keyof typeof CARD;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <m.section
      className={cx(CARD[tone], className)}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -5% 0px" }}
      transition={{ duration: DUR.base, ease: EASE_OUT, delay }}
    >
      {(title || action) && (
        <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
          <h2 className={tone === "plain" ? "text-lg font-extrabold tracking-tight" : "font-bold"}>
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </m.section>
  );
}

/**
 * Kepala halaman. Ilustrasi di kanan melewati tepi bawah, dan isi halaman menumpang di atas
 * undakan, jadi ada tiga lapis kedalaman: latar, ilustrasi, lalu kartu.
 */
export function PageHeader({
  title,
  subtitle,
  action,
  back,
  tone = "pucuk",
  art,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  back?: () => void;
  tone?: "pucuk" | "padi" | "hutan" | "langit";
  art?: ReactNode;
}) {
  return (
    <header
      data-tone={tone}
      className={cx(
        "page-hero relative isolate -mx-4 -mt-[max(1.25rem,env(safe-area-inset-top))] mb-[-2.25rem] overflow-hidden px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:-mx-6 sm:px-6 lg:mx-0 lg:-mt-2 lg:rounded-[32px] lg:px-7 lg:pt-6",
        art ? "min-h-58 pb-20 lg:min-h-64" : "pb-16",
      )}
    >
      <svg
        viewBox="0 0 1000 120"
        preserveAspectRatio="none"
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-24 w-full"
      >
        <path className="hero-band-1" d="M0 58C180 20 330 74 520 50S840 8 1000 34V120H0Z" />
        <path className="hero-band-2" d="M0 86C160 58 340 104 540 80S850 48 1000 70V120H0Z" />
      </svg>
      <div className="flex items-start gap-1">
        {back && (
          <IconButton label="Kembali" onClick={back} className="hero-ink -ml-3 hover:bg-white/20!">
            <ChevronLeft className="size-5" />
          </IconButton>
        )}
        <m.div
          className={cx("min-w-0 flex-1 pt-1.5", Boolean(art) && "pr-[34%] sm:pr-[38%]")}
          initial={{ opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: DUR.base, ease: EASE_OUT }}
        >
          <h1 className="hero-ink text-[1.75rem] leading-[1.1] font-extrabold tracking-tight wrap-break-word sm:text-4xl">
            {title}
          </h1>
          {subtitle && <p className="hero-muted mt-1.5 text-sm sm:text-base">{subtitle}</p>}
          {art && action && <div className="mt-4 flex">{action}</div>}
        </m.div>
        {!art && action}
      </div>
      {art && (
        <m.div
          className="pointer-events-none absolute right-2 bottom-10 -z-[5] sm:right-6"
          initial={{ opacity: 0, y: 26, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: DUR.slow, ease: EASE_OUT, delay: 0.08 }}
        >
          {art}
        </m.div>
      )}
    </header>
  );
}

const CONTROL =
  "w-full min-h-12 rounded-2xl border bg-card px-3.5 text-ink shadow-[inset_0_1px_2px_rgb(7_48_34/0.05)] transition-[border-color,box-shadow] duration-200 placeholder:text-muted/70 hover:border-brand-ink/35 focus:border-brand-ink focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--brand-ink)_16%,transparent)] focus:outline-none aria-invalid:border-danger";

export function Field({
  label,
  error,
  hint,
  suffix,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  suffix?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className={cx(CONTROL, suffix && "pr-16")}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? `${id}-d` : undefined}
          {...props}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-muted">
            {suffix}
          </span>
        )}
      </div>
      {(error || hint) && (
        <p id={`${id}-d`} className={cx("mt-1 text-[13px]", error ? "text-danger" : "text-muted")}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function Select({
  label,
  children,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <select id={id} className={CONTROL} {...props}>
        {children}
      </select>
    </div>
  );
}

export function TextArea({
  label,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <textarea id={id} rows={3} className={cx(CONTROL, "py-3")} {...props} />
    </div>
  );
}

/** Input angka dengan tombol kurang/tambah; mengirim string supaya koma desimal tetap diterima. */
export function Stepper({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 999,
  hideLabel,
  name,
  compact,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  step?: number;
  min?: number;
  max?: number;
  hideLabel?: boolean;
  name?: string;
  compact?: boolean;
}) {
  const id = useId();
  const bump = (delta: number) =>
    onChange(dec(clamp((parseNumber(value) ?? 0) + delta, min, max)).replaceAll(".", ""));
  return (
    <div>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-sm font-semibold"}>
        {label}
      </label>
      <div className={cx("flex items-center rounded-2xl border bg-card", !compact && "min-h-12")}>
        <IconButton label={`Kurangi ${label.toLowerCase()}`} onClick={() => bump(-step)}>
          <Minus className="size-4" />
        </IconButton>
        <input
          id={id}
          name={name}
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 bg-transparent text-center font-bold tabular-nums"
        />
        <IconButton label={`Tambah ${label.toLowerCase()}`} onClick={() => bump(step)}>
          <Plus className="size-4" />
        </IconButton>
      </div>
    </div>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cx(
        "flex gap-0.5 overflow-x-auto rounded-2xl bg-sunken p-1 shadow-[inset_0_1px_3px_rgb(7_48_34/0.08)] [scrollbar-width:none]",
        className,
      )}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            "press min-h-10 flex-1 rounded-xl px-1.5 text-[13px] font-semibold sm:px-3 sm:text-sm whitespace-nowrap",
            o.value === value
              ? "bg-card text-ink shadow-e1 dark:bg-[#30423b]"
              : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Progress({
  value,
  label,
  color = "var(--brand)",
  className,
}: {
  /** 0–1 */
  value: number;
  label: string;
  color?: string;
  className?: string;
}) {
  const pct = Math.round(clamp(value, 0, 1) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cx("h-2 overflow-hidden rounded-full", className)}
      style={{ background: `color-mix(in oklab, ${color} 18%, transparent)` }}
    >
      <div
        className="progress-fill h-full rounded-full"
        style={{
          width: `${pct}%`,
          background: `linear-gradient(90deg, ${color === "var(--brand)" ? "var(--brand-lit)" : `color-mix(in oklab, ${color}, #fff 22%)`}, ${color})`,
        }}
      />
    </div>
  );
}

/** Dialog bawaan browser: fokus terkunci, Esc menutup. Di ponsel tampil sebagai lembar bawah. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    if (open && el && !el.open) el.showModal();
  }, [open]);
  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-hidden rounded-t-[32px] border bg-card p-0 text-ink shadow-e2 sm:my-auto sm:rounded-[32px]"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line sm:hidden" />
        <div className="flex items-center justify-between gap-3 py-3 pr-3 pl-5">
          <h2 id={id} className="text-lg font-bold">
            {title}
          </h2>
          <IconButton label="Tutup" onClick={onClose}>
            <X className="size-5" />
          </IconButton>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </dialog>
  );
}

export function Confirm({
  open,
  onClose,
  onConfirm,
  title,
  body,
  action = "Hapus",
  busy,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  action?: string;
  busy?: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-muted">{body}</p>
      <div className="mt-5 flex gap-2">
        <Button variant="outline" className="flex-1" onClick={onClose}>
          Batal
        </Button>
        <Button variant="danger" className="flex-1" busy={busy} onClick={onConfirm}>
          {action}
        </Button>
      </div>
    </Sheet>
  );
}

export const FormError = ({ error }: { error: unknown }) =>
  error ? (
    <p role="alert" className="nudge rounded-2xl bg-danger-soft px-3.5 py-3 text-sm text-danger">
      {typeof error === "string" ? error : friendlyError(error)}
    </p>
  ) : null;

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-sm flex-col items-center gap-3 py-12 text-center"
    >
      <EmptyArt kind="rain" />
      <p>{friendlyError(error).replace(" dan data belum tersimpan", "")}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Coba lagi
      </Button>
    </div>
  );
}

export function Empty({
  title,
  body,
  action,
  art,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  art?: EmptyKind;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-4 py-6 text-center">
      {art && <EmptyArt kind={art} />}
      <p className="font-bold">{title}</p>
      {body && <p className="max-w-xs text-sm text-muted">{body}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Memuat" className="space-y-4">
      <div className="shimmer h-40 rounded-[32px]" />
      <div className="shimmer h-44 rounded-3xl" />
      <div className="shimmer h-32 rounded-3xl" />
    </div>
  );
}

type QueryLike<T> = {
  data: T | undefined;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
};

export function Loaded<T>({
  query,
  children,
}: {
  query: QueryLike<T>;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <div role="status" aria-label="Memuat" className="shimmer h-28 rounded-3xl" />;
}

export function DateNav({
  date,
  today,
  onChange,
}: {
  date: ISODate;
  today: ISODate;
  onChange: (date: ISODate) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="relative z-10 mb-4 flex lg:mx-7 items-center justify-between rounded-full border border-line/60 bg-glass p-1 shadow-e1 backdrop-blur-lg">
      <IconButton label="Hari sebelumnya" onClick={() => onChange(addDays(date, -1))}>
        <ChevronLeft className="size-5" />
      </IconButton>
      <div className="relative flex flex-1">
        <button
          type="button"
          className="min-h-11 flex-1 rounded-full text-center leading-tight hover:bg-sunken"
          onClick={() => input.current?.showPicker?.()}
          aria-label={`Pilih tanggal, sekarang ${formatLong(date)}`}
        >
          <span className="block font-bold">{relativeDay(date, today)}</span>
          {date >= addDays(today, -1) && (
            <span className="block text-xs text-muted">{formatLong(date)}</span>
          )}
        </button>
        <input
          ref={input}
          type="date"
          tabIndex={-1}
          aria-hidden
          value={date}
          max={today}
          onChange={(e) => e.target.value && e.target.value <= today && onChange(e.target.value)}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-0 opacity-0"
        />
      </div>
      <IconButton
        label="Hari berikutnya"
        disabled={date >= today}
        onClick={() => onChange(addDays(date, 1))}
      >
        <ChevronRight className="size-5" />
      </IconButton>
    </div>
  );
}

/** State string yang di-reset saat nilai sumber berubah. */
export function useSynced(source: string): [string, (v: string) => void] {
  const [state, setState] = useState({ source, value: source });
  if (state.source !== source) setState({ source, value: source });
  return [
    state.source === source ? state.value : source,
    (value: string) => setState({ source, value }),
  ];
}
