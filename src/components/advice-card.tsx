import { useUpdateProfile } from "@/lib/api";
import { weightAdvice, weightProgress } from "@/lib/body";
import { addDays, dateRange } from "@/lib/dates";
import { num, signed } from "@/lib/format";
import { useJourney } from "@/lib/journey";
import { EmptyArt } from "./art/empty-art";
import { Reveal } from "./motion";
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
    <Reveal>
      <section className="relative overflow-hidden rounded-[28px] bg-linear-to-br from-brand-soft to-padi-soft p-5 pr-32 sm:pr-48">
        <div className="absolute -right-2 bottom-0 max-sm:-right-6 max-sm:scale-90 sm:right-4 sm:scale-110">
          <EmptyArt kind="chart" />
        </div>
        <div className="relative min-w-0">
          <h2 className="text-lg font-extrabold tracking-tight">{advice.title}</h2>
          {advice.trend !== null && (
            <p className="text-sm font-semibold">
              Tren 14 hari: {signed(advice.trend)} kg per minggu
            </p>
          )}
          <p className="mt-1 max-w-[56ch] text-sm text-ink/75">{advice.body}</p>
          {bump !== null && (
            <Button
              size="sm"
              variant="primary"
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
    </Reveal>
  );
}
