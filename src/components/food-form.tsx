import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { must, useWrite, type Food } from "@/lib/api";
import { dec } from "@/lib/format";
import { readForm, zNumber, zOptionalNumber, zText, type FormErrors } from "@/lib/forms";
import { supabase } from "@/lib/supabase";
import { Button, Confirm, Field, FormError, Select } from "./ui";

export const CATEGORIES: Record<string, string> = {
  karbohidrat: "Karbohidrat",
  protein_hewani: "Protein hewani",
  protein_nabati: "Protein nabati",
  sayur: "Sayuran",
  buah: "Buah",
  susu: "Susu & olahan",
  masakan: "Masakan",
  camilan: "Camilan",
  minuman: "Minuman",
  lainnya: "Lainnya",
};

const schema = z.object({
  name: zText("Nama makanan", 80),
  serving_label: zText("Ukuran porsi", 60),
  category: z.string(),
  kcal: zNumber("Kalori", 0, 5000),
  protein_g: zNumber("Protein", 0, 500),
  price_idr: zOptionalNumber("Harga", 0, 10_000_000, { integer: true }),
});

export function FoodForm({
  food,
  initialName = "",
  onSaved,
}: {
  food?: Food | null;
  initialName?: string;
  onSaved: (food: Food | null) => void;
}) {
  const [errors, setErrors] = useState<FormErrors>({});
  const [confirming, setConfirming] = useState(false);
  const save = useWrite(
    async (v: z.output<typeof schema>) =>
      food
        ? must(supabase.from("foods").update(v).eq("id", food.id).select().single())
        : must(supabase.from("foods").insert(v).select().single()),
    {
      touches: ["foods"],
      success: "Makanan tersimpan",
      inline: true,
      onSuccess: (f) => onSaved(f),
    },
  );
  const remove = useWrite(async () => must(supabase.from("foods").delete().eq("id", food!.id)), {
    touches: ["foods"],
    success: "Makanan dihapus",
    onSuccess: () => onSaved(null),
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = readForm(schema, e.currentTarget);
    setErrors(r.errors ?? {});
    if (r.data) save.mutate(r.data);
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field
        label="Nama makanan"
        name="name"
        defaultValue={food?.name ?? initialName}
        error={errors.name}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Ukuran porsi"
          name="serving_label"
          defaultValue={food?.serving_label ?? "1 porsi"}
          error={errors.serving_label}
        />
        <Select label="Kategori" name="category" defaultValue={food?.category ?? "lainnya"}>
          {Object.entries(CATEGORIES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <Field
          label="Kalori per porsi"
          name="kcal"
          inputMode="decimal"
          suffix="kkal"
          defaultValue={food ? dec(food.kcal).replaceAll(".", "") : ""}
          error={errors.kcal}
        />
        <Field
          label="Protein per porsi"
          name="protein_g"
          inputMode="decimal"
          suffix="g"
          defaultValue={food ? dec(food.protein_g) : ""}
          error={errors.protein_g}
        />
      </div>
      <Field
        label="Harga per porsi (opsional)"
        name="price_idr"
        inputMode="numeric"
        suffix="Rp"
        defaultValue={food?.price_idr ?? ""}
        error={errors.price_idr}
      />
      <p className="text-[13px] text-muted">
        Angka nutrisi adalah perkiraan. Sesuaikan dengan label kemasan, ukuran porsi, dan cara
        memasak Anda.
      </p>
      <FormError error={save.error} />
      <div className="flex gap-2">
        {food && (
          <Button variant="danger" onClick={() => setConfirming(true)}>
            <Trash2 className="size-4" aria-hidden /> Hapus
          </Button>
        )}
        <Button type="submit" busy={save.isPending} className="flex-1">
          Simpan
        </Button>
      </div>
      <Confirm
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => remove.mutate()}
        busy={remove.isPending}
        title="Hapus makanan ini?"
        body="Riwayat makan yang sudah tercatat tetap utuh. Makanan ini hanya hilang dari daftar pilihan."
      />
    </form>
  );
}
