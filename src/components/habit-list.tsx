import { Check } from "lucide-react";
import { useToggleHabit } from "@/lib/api";
import type { ISODate } from "@/lib/dates";
import { useJourney } from "@/lib/journey";
import { cx } from "./ui";

export function HabitList({ date, single }: { date: ISODate; single?: boolean }) {
  const { habitsOf } = useJourney();
  const toggle = useToggleHabit();
  return (
    <ul className={cx("grid gap-x-6 sm:grid-cols-2", single && "lg:grid-cols-1")}>
      {habitsOf(date).map((h) => {
        const pending =
          toggle.isPending && toggle.variables.habit === h.key && toggle.variables.date === date;
        const done = pending ? toggle.variables.done : h.done;
        return (
          <li key={h.key}>
            <button
              type="button"
              role="checkbox"
              aria-checked={done}
              disabled={!h.applicable || toggle.isPending}
              onClick={() => toggle.mutate({ date, habit: h.key, done: !h.done, auto: h.auto })}
              className="flex min-h-12 w-full items-center gap-3 rounded-xl text-left disabled:cursor-default"
            >
              <span
                aria-hidden
                className={cx(
                  "grid size-6 shrink-0 place-items-center rounded-lg border-2 transition",
                  done && h.applicable ? "border-brand bg-brand text-on-brand" : "border-line",
                  !h.applicable && "border-dashed",
                )}
              >
                {done && h.applicable && <Check className="size-4" strokeWidth={3} />}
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
