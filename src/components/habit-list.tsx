import {
  Apple,
  BedDouble,
  Check,
  Droplets,
  Dumbbell,
  Egg,
  Moon,
  Smartphone,
  Sun,
  Sunrise,
  type LucideIcon,
} from "lucide-react";
import { useToggleHabit } from "@/lib/api";
import type { ISODate } from "@/lib/dates";
import type { HabitKey } from "@/lib/habits";
import { useJourney } from "@/lib/journey";
import { cx } from "./ui";

const ICONS: Record<HabitKey, LucideIcon> = {
  breakfast: Sunrise,
  lunch: Sun,
  snack: Apple,
  dinner: Moon,
  protein: Egg,
  water: Droplets,
  workout: Dumbbell,
  sleep: BedDouble,
  screen: Smartphone,
};

export function HabitList({ date, single }: { date: ISODate; single?: boolean }) {
  const { habitsOf } = useJourney();
  const toggle = useToggleHabit();
  return (
    <ul className={cx("grid gap-x-6 sm:grid-cols-2", single && "lg:grid-cols-1")}>
      {habitsOf(date).map((h) => {
        const pending =
          toggle.isPending && toggle.variables.habit === h.key && toggle.variables.date === date;
        const done = pending ? toggle.variables.done : h.done;
        const on = done && h.applicable;
        const Icon = ICONS[h.key];
        return (
          <li key={h.key}>
            <button
              type="button"
              role="checkbox"
              aria-checked={done}
              disabled={!h.applicable || toggle.isPending}
              onClick={() => toggle.mutate({ date, habit: h.key, done: !h.done, auto: h.auto })}
              className="press group -mx-2 flex min-h-13 w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 text-left hover:bg-sunken/70 disabled:cursor-default"
            >
              <span
                aria-hidden
                className={cx(
                  "relative grid size-9 shrink-0 place-items-center rounded-xl transition-colors duration-300",
                  on
                    ? "bg-linear-to-b from-[color-mix(in_oklab,var(--brand),var(--brand-lit)_55%)] to-brand text-on-brand shadow-brand"
                    : "bg-sunken text-muted",
                  !h.applicable && "opacity-50",
                )}
              >
                {on ? (
                  <Check className="check-pop size-5" strokeWidth={3} />
                ) : (
                  <Icon className="size-[18px]" />
                )}
              </span>
              <span className={cx("min-w-0 leading-snug", !h.applicable && "text-muted")}>
                {h.label}
                {h.hint && <span className="block text-[13px] text-muted">{h.hint}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
