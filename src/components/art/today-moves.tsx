import { AnimatePresence, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useState } from "react";
import { cx } from "@/components/ui";
import type { PlanExercise } from "@/lib/api";
import { DUR, EASE_OUT } from "@/lib/motion";
import { targetText } from "@/lib/workout";
import { Figure, hasFigure } from "./figure";

const EACH = 6000;

/** Daftar gerakan hari ini dengan peraga. Berganti sendiri sampai pengguna memilih satu gerakan. */
export function TodayMoves({ exercises }: { exercises: PlanExercise[] }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(false);
  const still = useReducedMotion();
  useEffect(() => {
    if (picked || still || exercises.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % exercises.length), EACH);
    return () => clearInterval(timer);
  }, [picked, still, exercises.length]);
  const active = exercises[index % exercises.length];
  if (!active) return null;
  return (
    <div className="mt-4 grid gap-4 md:grid-cols-2 md:gap-6">
      <div className="stage relative flex flex-col overflow-hidden rounded-3xl p-4">
        {hasFigure(active.slug) && (
          <Figure
            slug={active.slug}
            label={`Peraga ${active.name}`}
            className="mx-auto h-44 w-full sm:h-52"
          />
        )}
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={active.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: DUR.tap } }}
            transition={{ duration: DUR.quick, ease: EASE_OUT }}
            className="mt-3 min-h-16"
          >
            <p className="text-sm leading-snug font-medium text-balance">{active.cue}</p>
          </m.div>
        </AnimatePresence>
        <span aria-hidden className="mt-2 flex gap-1.5">
          {exercises.map((e, i) => (
            <span
              key={e.id}
              className={cx(
                "h-1.5 rounded-full transition-all duration-500",
                i === index ? "w-6 bg-brand" : "w-1.5 bg-brand/25",
              )}
            />
          ))}
        </span>
      </div>
      <ul className="self-center">
        {exercises.map((e, i) => (
          <li key={e.id}>
            <button
              type="button"
              aria-pressed={i === index}
              onClick={() => {
                setPicked(true);
                setIndex(i);
              }}
              className={cx(
                "press flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-3 text-left text-sm",
                i === index ? "bg-brand-soft text-brand-ink" : "hover:bg-sunken",
              )}
            >
              <span className="font-semibold">{e.name}</span>
              <span className={cx("text-right", i !== index && "text-muted")}>{targetText(e)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
