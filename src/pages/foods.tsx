import { Pencil, Plus, Star } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { FoodIcon } from "@/components/art/food-icon";
import { CATEGORIES, FoodForm } from "@/components/food-form";
import {
  Button,
  Card,
  Empty,
  Field,
  IconButton,
  Loaded,
  PageHeader,
  Select,
  Sheet,
} from "@/components/ui";
import { must, useFoods, useWrite, type Food } from "@/lib/api";
import { dec, num } from "@/lib/format";
import { supabase } from "@/lib/supabase";

export default function FoodsPage() {
  const foods = useFoods();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState<Food | "new" | null>(null);
  const favorite = useWrite(
    async (f: Food) =>
      must(supabase.from("foods").update({ is_favorite: !f.is_favorite }).eq("id", f.id)),
    { touches: ["foods"] },
  );
  const search = query.trim().toLowerCase();
  return (
    <div>
      <PageHeader
        title="Database makanan"
        tone="padi"
        subtitle="Nilai perkiraan per porsi. Ubah sesuai kemasan dan cara memasak Anda."
        back={() => void navigate("/nutrition")}
        action={
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus className="size-4" aria-hidden /> Baru
          </Button>
        }
      />
      <Card tone="high" className="relative z-10 mb-4 grid grid-cols-[1fr_auto] gap-3 lg:mx-7">
        <Field
          label="Cari"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select label="Kategori" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Semua</option>
          <option value="favorite">Favorit</option>
          {Object.entries(CATEGORIES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </Card>
      <Card>
        <Loaded query={foods}>
          {(all) => {
            const list = all.filter(
              (f) =>
                f.name.toLowerCase().includes(search) &&
                (!category || (category === "favorite" ? f.is_favorite : f.category === category)),
            );
            if (!list.length)
              return (
                <Empty
                  art="search"
                  title="Tidak ada yang cocok"
                  body="Ubah pencarian atau tambahkan makanan baru."
                />
              );
            return (
              <ul className="gap-x-8 divide-y md:grid md:grid-cols-2 md:divide-y-0">
                {list.map((f) => (
                  <li key={f.id} className="group flex items-center gap-1 py-1">
                    <FoodIcon
                      name={f.name}
                      category={f.category}
                      className="mr-2 size-12 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                    />
                    <div className="min-w-0 flex-1 py-2">
                      <p className="font-semibold">{f.name}</p>
                      <p className="text-sm text-muted">
                        {f.serving_label} · {num(f.kcal)} kkal · {dec(f.protein_g)} g protein
                      </p>
                    </div>
                    <IconButton
                      label={
                        f.is_favorite ? `Hapus ${f.name} dari favorit` : `Jadikan ${f.name} favorit`
                      }
                      aria-pressed={f.is_favorite}
                      onClick={() => favorite.mutate(f)}
                    >
                      <Star
                        className={
                          f.is_favorite ? "check-pop size-5 fill-current text-padi" : "size-5"
                        }
                      />
                    </IconButton>
                    <IconButton label={`Edit ${f.name}`} onClick={() => setEditing(f)}>
                      <Pencil className="size-4" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            );
          }}
        </Loaded>
      </Card>
      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Makanan baru" : "Edit makanan"}
      >
        <FoodForm food={editing === "new" ? null : editing} onSaved={() => setEditing(null)} />
      </Sheet>
    </div>
  );
}
