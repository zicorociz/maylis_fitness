import { Plus, Search, Star, Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { z } from "zod";
import { must, useFoods, useRecentMeals, useWrite, type Food, type Meal } from "@/lib/api";
import type { ISODate } from "@/lib/dates";
import { dec, num, parseNumber } from "@/lib/format";
import { readForm, zNumber, zOptionalNumber, type FormErrors } from "@/lib/forms";
import type { MealType } from "@/lib/habits";
import { supabase } from "@/lib/supabase";
import { FoodIcon } from "./art/food-icon";
import { FoodForm } from "./food-form";
import { Button, Empty, Field, FormError, Loaded, Segmented, Select, Sheet, Stepper } from "./ui";

export const MEALS: { type: MealType; label: string }[] = [
  { type: "breakfast", label: "Sarapan" },
  { type: "lunch", label: "Makan siang" },
  { type: "snack", label: "Camilan" },
  { type: "dinner", label: "Makan malam" },
];

type Draft = {
  food_id: string | null;
  food_name: string;
  serving_label: string;
  quantity: number;
  kcal_per_serving: number;
  protein_per_serving: number;
  cost_idr: number | null;
  /** Harga dari database makanan, dikalikan jumlah porsi saat mengisi biaya. */
  price: number | null;
};

const fromFood = (f: Food): Draft => ({
  food_id: f.id,
  food_name: f.name,
  serving_label: f.serving_label,
  quantity: 1,
  kcal_per_serving: f.kcal,
  protein_per_serving: f.protein_g,
  cost_idr: null,
  price: f.price_idr,
});
const fromMeal = (m: Meal): Draft => ({ ...m, price: null });

const plain = (n: number) => dec(n).replaceAll(".", "");

const schema = z.object({
  meal_type: z.enum(["breakfast", "lunch", "snack", "dinner"]),
  quantity: zNumber("Jumlah porsi", 0.1, 50),
  kcal_per_serving: zNumber("Kalori", 0, 5000),
  protein_per_serving: zNumber("Protein", 0, 500),
  cost_idr: zOptionalNumber("Biaya", 0, 10_000_000, { integer: true }),
});

function EntryForm({
  draft,
  entry,
  date,
  mealType,
  onDone,
}: {
  draft: Draft;
  entry?: Meal;
  date: ISODate;
  mealType: MealType;
  onDone: () => void;
}) {
  const [errors, setErrors] = useState<FormErrors>({});
  const [quantity, setQuantity] = useState(plain(draft.quantity));
  const [kcal, setKcal] = useState(plain(draft.kcal_per_serving));
  const [protein, setProtein] = useState(plain(draft.protein_per_serving));
  const [updateFood, setUpdateFood] = useState(false);
  const q = parseNumber(quantity) ?? 0;
  const edited =
    parseNumber(kcal) !== draft.kcal_per_serving ||
    parseNumber(protein) !== draft.protein_per_serving;

  const save = useWrite(
    async (v: z.output<typeof schema>) => {
      if (entry) await must(supabase.from("meal_logs").update(v).eq("id", entry.id));
      else
        await must(
          supabase.from("meal_logs").insert({
            ...v,
            log_date: date,
            food_id: draft.food_id,
            food_name: draft.food_name,
            serving_label: draft.serving_label,
          }),
        );
      if (updateFood && edited && draft.food_id)
        await must(
          supabase
            .from("foods")
            .update({ kcal: v.kcal_per_serving, protein_g: v.protein_per_serving })
            .eq("id", draft.food_id),
        );
    },
    {
      touches: ["meals", "days", "foods"],
      success: "Catatan makan tersimpan",
      inline: true,
      onSuccess: onDone,
    },
  );
  const remove = useWrite(
    async () => must(supabase.from("meal_logs").delete().eq("id", entry!.id)),
    {
      touches: ["meals", "days"],
      success: "Catatan dihapus",
      inline: true,
      onSuccess: onDone,
    },
  );

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = readForm(schema, e.currentTarget);
    setErrors(r.errors ?? {});
    if (r.data) save.mutate(r.data);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="stage flex items-center gap-4 rounded-3xl p-4">
        <FoodIcon name={draft.food_name} className="size-20 rounded-3xl shadow-e1" />
        <div className="min-w-0">
          <p className="font-bold">{draft.food_name}</p>
          <p className="text-sm text-muted">{draft.serving_label}</p>
          <p className="mt-2 text-xl font-extrabold" aria-live="polite">
            ≈ {num(q * (parseNumber(kcal) ?? 0))} kkal · {dec(q * (parseNumber(protein) ?? 0))} g
            protein
          </p>
        </div>
      </div>
      <Stepper
        label="Jumlah porsi"
        name="quantity"
        value={quantity}
        onChange={setQuantity}
        step={0.5}
        min={0.5}
        max={50}
      />
      {errors.quantity && <FormError error={errors.quantity} />}
      <Select label="Waktu makan" name="meal_type" defaultValue={entry?.meal_type ?? mealType}>
        {MEALS.map((m) => (
          <option key={m.type} value={m.type}>
            {m.label}
          </option>
        ))}
      </Select>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Kalori per porsi"
          name="kcal_per_serving"
          inputMode="decimal"
          suffix="kkal"
          value={kcal}
          onChange={(e) => setKcal(e.target.value)}
          error={errors.kcal_per_serving}
        />
        <Field
          label="Protein per porsi"
          name="protein_per_serving"
          inputMode="decimal"
          suffix="g"
          value={protein}
          onChange={(e) => setProtein(e.target.value)}
          error={errors.protein_per_serving}
        />
      </div>
      {edited && draft.food_id && (
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={updateFood}
            onChange={(e) => setUpdateFood(e.target.checked)}
            className="size-5 accent-[var(--brand)]"
          />
          Simpan juga angka ini di database makanan
        </label>
      )}
      <Field
        key={draft.price ? quantity : "cost"}
        label="Biaya tambahan (opsional)"
        name="cost_idr"
        inputMode="numeric"
        suffix="Rp"
        hint="Isi jika memakai budget makanan tambahan."
        defaultValue={draft.cost_idr ?? (draft.price ? Math.round(draft.price * q) : "")}
        error={errors.cost_idr}
      />
      <FormError error={save.error ?? remove.error} />
      <div className="flex gap-2">
        {entry && (
          <Button variant="danger" busy={remove.isPending} onClick={() => remove.mutate()}>
            <Trash2 className="size-4" aria-hidden /> Hapus
          </Button>
        )}
        <Button type="submit" busy={save.isPending} className="flex-1">
          Simpan
        </Button>
      </div>
    </form>
  );
}

function Picker({
  onPick,
  onCreate,
}: {
  onPick: (d: Draft) => void;
  onCreate: (name: string) => void;
}) {
  const foods = useFoods();
  const recent = useRecentMeals();
  const [tab, setTab] = useState<"recent" | "favorite" | "all">("recent");
  const [query, setQuery] = useState("");
  const favorite = useWrite(
    async (f: Food) =>
      must(supabase.from("foods").update({ is_favorite: !f.is_favorite }).eq("id", f.id)),
    { touches: ["foods"] },
  );
  // Riwayat unik, terbaru dulu, membawa porsi terakhir supaya cukup sekali ketuk.
  const history = useMemo(() => {
    const seen = new Map<string, Meal>();
    for (const m of recent.data ?? []) {
      const key = `${m.food_name}|${m.serving_label}`.toLowerCase();
      if (!seen.has(key)) seen.set(key, m);
    }
    return [...seen.values()].slice(0, 25);
  }, [recent.data]);

  const search = query.trim().toLowerCase();
  const noHistory = recent.data !== undefined && history.length === 0;
  const active = search || (tab === "recent" && noHistory) ? "all" : tab;

  return (
    <div className="min-h-[60dvh]">
      <div className="sticky top-0 z-10 space-y-3 bg-card pb-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-3.5 left-3.5 size-5 text-muted"
            aria-hidden
          />
          <input
            type="search"
            aria-label="Cari makanan"
            placeholder="Cari nasi, telur, tempe…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-12 w-full rounded-xl border bg-card pr-3 pl-11"
          />
        </div>
        {!search && (
          <Segmented
            label="Sumber makanan"
            value={active}
            onChange={setTab}
            options={[
              ...(noHistory ? [] : [{ value: "recent" as const, label: "Terakhir" }]),
              { value: "favorite", label: "Favorit" },
              { value: "all", label: "Semua" },
            ]}
          />
        )}
      </div>
      {active === "recent" ? (
        <Loaded query={recent}>
          {() => (
            <ul className="divide-y">
              {history.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => onPick(fromMeal(m))}
                    className="press flex w-full items-center gap-3 rounded-2xl py-2.5 text-left hover:bg-sunken/70"
                  >
                    <FoodIcon name={m.food_name} />
                    <span className="min-w-0">
                      <span className="block font-semibold">{m.food_name}</span>
                      <span className="block text-sm text-muted">
                        {dec(m.quantity)} × {m.serving_label} · {num(m.kcal)} kkal ·{" "}
                        {dec(m.protein_g)} g
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Loaded>
      ) : (
        <Loaded query={foods}>
          {(all) => {
            const list = all.filter((f) =>
              search
                ? f.name.toLowerCase().includes(search)
                : active === "favorite"
                  ? f.is_favorite
                  : true,
            );
            return list.length ? (
              <ul className="divide-y">
                {list.map((f) => (
                  <li key={f.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onPick(fromFood(f))}
                      className="press flex min-w-0 flex-1 items-center gap-3 rounded-2xl py-2.5 text-left hover:bg-sunken/70"
                    >
                      <FoodIcon name={f.name} category={f.category} />
                      <span className="min-w-0">
                        <span className="block font-semibold">{f.name}</span>
                        <span className="block text-sm text-muted">
                          {f.serving_label} · {num(f.kcal)} kkal · {dec(f.protein_g)} g
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={
                        f.is_favorite ? `Hapus ${f.name} dari favorit` : `Jadikan ${f.name} favorit`
                      }
                      aria-pressed={f.is_favorite}
                      onClick={() => favorite.mutate(f)}
                      className="grid size-11 shrink-0 place-items-center text-muted"
                    >
                      <Star
                        className={
                          f.is_favorite ? "check-pop size-5 fill-current text-padi" : "size-5"
                        }
                        aria-hidden
                      />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty
                art={search ? "search" : "star"}
                title={search ? "Makanan tidak ditemukan" : "Belum ada favorit"}
                body={
                  search
                    ? "Tambahkan sebagai makanan baru."
                    : "Ketuk bintang di daftar Semua untuk menyimpannya di sini."
                }
              />
            );
          }}
        </Loaded>
      )}
      <Button variant="soft" className="mt-3 w-full" onClick={() => onCreate(query.trim())}>
        <Plus className="size-4" aria-hidden /> Makanan baru
      </Button>
    </div>
  );
}

export type MealTarget = { mealType: MealType; entry?: Meal };

export function MealSheet({
  target,
  date,
  onClose,
}: {
  target: MealTarget | null;
  date: ISODate;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [creating, setCreating] = useState<string | null>(null);
  const close = () => {
    setDraft(null);
    setCreating(null);
    onClose();
  };
  const active = target?.entry ? fromMeal(target.entry) : draft;
  const label = MEALS.find((m) => m.type === target?.mealType)?.label ?? "";
  return (
    <Sheet
      open={target !== null}
      onClose={close}
      title={
        target?.entry
          ? "Edit catatan"
          : creating !== null
            ? "Makanan baru"
            : `Tambah ke ${label.toLowerCase()}`
      }
    >
      {target &&
        (active ? (
          <EntryForm
            draft={active}
            entry={target.entry}
            date={date}
            mealType={target.mealType}
            onDone={close}
          />
        ) : creating !== null ? (
          <FoodForm
            initialName={creating}
            onSaved={(f) => {
              setCreating(null);
              if (f) setDraft(fromFood(f));
            }}
          />
        ) : (
          <Picker onPick={setDraft} onCreate={setCreating} />
        ))}
    </Sheet>
  );
}
