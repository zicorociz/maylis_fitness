import { TrendingUp } from "lucide-react";
import { useUpdateProfile } from "@/lib/api";
import { weightAdvice, weightProgress } from "@/lib/body";
import { addDays, dateRange } from "@/lib/dates";
import { num, signed } from "@/lib/format";
import { useJourney } from "@/lib/journey";
import { Button, FormError } from "./ui";

export function AdviceCard() {
  const j = useJourney();
  const p = j.profile;
  const update = useUpdateProfile("Target kalori dinaikkan");
  const advice = weightAdvice({
    today: j.today,
    weights: j.weights,
    kcal14: dateRange(addDays(j.today, -14), addDays(j.today, -1)).map((d) => j.dayOf(d).kcal),
    kcalMin: p.kcal_min,
    adjustedOn: p.kcal_adjusted_on,
    allTargetsReached: weightProgress(j.latestWeight, p).next === null,
  });
  const bump = advice.suggestKcal;
  return (
    <section className="flex gap-3 rounded-2xl border bg-card p-4 sm:p-5">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-ink">
        <TrendingUp className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <h2 className="font-bold">{advice.title}</h2>
        {advice.trend !== null && (
          <p className="text-sm font-semibold">
            Tren 14 hari: {signed(advice.trend)} kg per minggu
          </p>
        )}
        <p className="mt-1 text-sm text-muted">{advice.body}</p>
        {bump !== null && (
          <Button
            size="sm"
            variant="soft"
            className="mt-3"
            busy={update.isPending}
            onClick={() =>
              update.mutate({
                kcal_min: p.kcal_min + bump,
                kcal_max: p.kcal_max + bump + 50,
                kcal_adjusted_on: j.today,
              })
            }
          >
            Naikkan target jadi {num(p.kcal_min + bump)}–{num(p.kcal_max + bump + 50)} kkal
          </Button>
        )}
        <FormError error={update.error} />
      </div>
    </section>
  );
}
