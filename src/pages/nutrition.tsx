import { Copy, GlassWater, Pencil, Plus, Trash2, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { MealSheet, MEALS, type MealTarget } from "@/components/meal-sheet";
import {
  Button,
  Card,
  DateNav,
  FormError,
  IconButton,
  Loaded,
  PageHeader,
  Progress,
  Sheet,
  Stepper,
} from "@/components/ui";
import { useDateParam } from "@/hooks/use-date-param";
import { must, useAddWater, useMeals, useWater, useWrite, type Meal, type Water } from "@/lib/api";
import { addDays, type ISODate } from "@/lib/dates";
import { dec, liters, num, parseNumber, rupiah, sum } from "@/lib/format";
import type { MealType } from "@/lib/habits";
import { useJourney } from "@/lib/journey";
import { supabase } from "@/lib/supabase";

function Macro({
  label,
  value,
  min,
  max,
  unit,
  color,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  color: string;
}) {
  const left = min - value;
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tracking-tight">
        {num(value)}{" "}
        <span className="text-sm font-semibold tracking-normal text-muted">{unit}</span>
      </p>
      <Progress value={value / min} label={label} color={color} className="my-2" />
      <p className="text-[13px] text-muted">
        {left > 0
          ? `Sisa ${num(Math.ceil(left))} ${unit} ke target ${num(min)}–${num(max)}`
          : value > max
            ? `Di atas rentang ${num(min)}–${num(max)} ${unit}`
            : `Target ${num(min)}–${num(max)} ${unit} tercapai`}
      </p>
    </div>
  );
}

function WaterCard({ date }: { date: ISODate }) {
  const { profile, dayOf } = useJourney();
  const logs = useWater(date);
  const add = useAddWater();
  const [editing, setEditing] = useState<Water | null>(null);
  const [custom, setCustom] = useState(false);
  const [amount, setAmount] = useState("300");
  const total = logs.data ? sum(logs.data.map((w) => w.amount_ml)) : dayOf(date).water;
  const value = parseNumber(amount);
  const valid = value !== null && Number.isInteger(value) && value >= 10 && value <= 3000;
  const close = () => {
    setEditing(null);
    setCustom(false);
  };
  const save = useWrite(
    async () =>
      editing
        ? must(supabase.from("water_logs").update({ amount_ml: value! }).eq("id", editing.id))
        : must(supabase.from("water_logs").insert({ log_date: date, amount_ml: value! })),
    { touches: ["water", "days"], inline: true, onSuccess: close },
  );
  const remove = useWrite(
    async (id: string) => must(supabase.from("water_logs").delete().eq("id", id)),
    {
      touches: ["water", "days"],
    },
  );
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <GlassWater className="size-5" style={{ color: "var(--c-water)" }} aria-hidden /> Air
          minum
        </span>
      }
      action={
        <span className="text-sm">
          <strong>{liters(total)}</strong>{" "}
          <span className="text-muted">/ {liters(profile.water_target_ml)} L</span>
        </span>
      }
    >
      <Progress value={total / profile.water_target_ml} label="Air minum" color="var(--c-water)" />
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[250, 500].map((ml) => (
          <Button
            key={ml}
            size="sm"
            variant="outline"
            disabled={add.isPending}
            onClick={() => add.mutate({ date, amount: ml })}
          >
            + {ml} ml
          </Button>
        ))}
        <Button size="sm" variant="outline" onClick={() => setCustom(true)}>
          Lainnya
        </Button>
      </div>
      {logs.data && logs.data.length > 0 && (
        <details className="mt-2">
          <summary className="flex min-h-11 items-center text-sm font-semibold text-brand-ink">
            {logs.data.length} catatan
          </summary>
          <ul className="divide-y">
            {logs.data.map((w) => (
              <li key={w.id} className="flex items-center text-sm">
                <span className="flex-1">
                  {num(w.amount_ml)} ml{" "}
                  <span className="text-muted">
                    ·{" "}
                    {new Date(w.created_at).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </span>
                <IconButton
                  label={`Edit ${w.amount_ml} ml`}
                  onClick={() => {
                    setAmount(String(w.amount_ml));
                    setEditing(w);
                  }}
                >
                  <Pencil className="size-4" />
                </IconButton>
                <IconButton
                  label={`Hapus ${w.amount_ml} ml`}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(w.id)}
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </li>
            ))}
          </ul>
        </details>
      )}
      <Sheet
        open={custom || editing !== null}
        onClose={close}
        title={editing ? "Edit catatan air" : "Tambah air"}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) save.mutate();
          }}
        >
          <Stepper
            label="Jumlah (ml)"
            value={amount}
            onChange={setAmount}
            step={50}
            min={50}
            max={3000}
          />
          {!valid && <FormError error="Isi antara 10 dan 3.000 ml." />}
          <FormError error={save.error} />
          <Button type="submit" className="w-full" disabled={!valid} busy={save.isPending}>
            Simpan
          </Button>
        </form>
      </Sheet>
    </Card>
  );
}

export function NutritionPage() {
  const { today, profile: p } = useJourney();
  const [date, setDate] = useDateParam(today);
  const meals = useMeals(date);
  const yesterday = useMeals(addDays(date, -1));
  const [target, setTarget] = useState<MealTarget | null>(null);
  const copy = useWrite(
    async (type: MealType) =>
      must(
        supabase.from("meal_logs").insert(
          yesterday
            .data!.filter((m) => m.meal_type === type)
            .map((m) => ({
              log_date: date,
              meal_type: type,
              food_id: m.food_id,
              food_name: m.food_name,
              serving_label: m.serving_label,
              quantity: m.quantity,
              kcal_per_serving: m.kcal_per_serving,
              protein_per_serving: m.protein_per_serving,
              cost_idr: m.cost_idr,
            })),
        ),
      ),
    { touches: ["meals", "days"], success: "Menu hari sebelumnya disalin" },
  );

  return (
    <div>
      <PageHeader
        title="Nutrition"
        action={
          <Link
            to="/nutrition/foods"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-card px-3.5 text-sm font-semibold"
          >
            <UtensilsCrossed className="size-4" aria-hidden /> Database
          </Link>
        }
      />
      <DateNav date={date} today={today} onChange={setDate} />
      <Loaded query={meals}>
        {(list) => {
          const cost = sum(list.map((m) => m.cost_idr ?? 0));
          return (
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="space-y-4 lg:order-2">
                <Card>
                  <div className="grid grid-cols-2 gap-5">
                    <Macro
                      label="Kalori"
                      value={sum(list.map((m) => m.kcal))}
                      min={p.kcal_min}
                      max={p.kcal_max}
                      unit="kkal"
                      color="var(--c-kcal)"
                    />
                    <Macro
                      label="Protein"
                      value={sum(list.map((m) => m.protein_g))}
                      min={p.protein_min}
                      max={p.protein_max}
                      unit="g"
                      color="var(--c-protein)"
                    />
                  </div>
                  {cost > 0 && (
                    <p className="mt-4 border-t pt-3 text-sm">
                      Biaya makanan tambahan <strong>{rupiah(cost)}</strong>{" "}
                      <span className="text-muted">
                        dari budget {rupiah(p.food_budget_min)}–{num(p.food_budget_max)}
                        {cost > p.food_budget_max
                          ? `, lebih ${rupiah(cost - p.food_budget_max)}`
                          : ""}
                      </span>
                    </p>
                  )}
                </Card>
                <WaterCard date={date} />
              </div>
              <div className="space-y-4">
                {MEALS.map(({ type, label }) => {
                  const items = list.filter((m) => m.meal_type === type);
                  const before = yesterday.data?.filter((m) => m.meal_type === type) ?? [];
                  return (
                    <Card
                      key={type}
                      title={label}
                      action={
                        <div className="flex items-center gap-1">
                          {items.length > 0 && (
                            <span className="text-sm text-muted">
                              {num(sum(items.map((m) => m.kcal)))} kkal
                            </span>
                          )}
                          <IconButton
                            label={`Tambah ${label.toLowerCase()}`}
                            className="bg-brand-soft text-brand-ink"
                            onClick={() => setTarget({ mealType: type })}
                          >
                            <Plus className="size-5" />
                          </IconButton>
                        </div>
                      }
                    >
                      {items.length ? (
                        <ul className="divide-y">
                          {items.map((m: Meal) => (
                            <li key={m.id}>
                              <button
                                type="button"
                                onClick={() => setTarget({ mealType: type, entry: m })}
                                className="flex w-full items-center justify-between gap-3 py-3 text-left"
                                aria-label={`Edit ${m.food_name}`}
                              >
                                <span className="min-w-0">
                                  <span className="block font-semibold">{m.food_name}</span>
                                  <span className="block text-sm text-muted">
                                    {dec(m.quantity)} × {m.serving_label}
                                  </span>
                                </span>
                                <span className="shrink-0 text-right text-sm tabular-nums">
                                  <span className="block font-semibold">{num(m.kcal)} kkal</span>
                                  <span className="block text-muted">
                                    {dec(m.protein_g)} g protein
                                  </span>
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 text-sm text-muted">
                          Belum ada catatan.
                          {before.length > 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              busy={copy.isPending && copy.variables === type}
                              disabled={copy.isPending}
                              onClick={() => copy.mutate(type)}
                            >
                              <Copy className="size-4" aria-hidden /> Salin hari sebelumnya
                            </Button>
                          )}
                        </div>
                      )}
                    </Card>
                  );
                })}
                <p className="text-[13px] text-muted">
                  Kalori dan protein adalah perkiraan. Porsi dan cara memasak bisa mengubah
                  angkanya.
                </p>
              </div>
            </div>
          );
        }}
      </Loaded>
      <MealSheet target={target} date={date} onClose={() => setTarget(null)} />
    </div>
  );
}
