import { useState } from "react";
import { useMeasurements } from "@/lib/api";
import { addDays, dateRange, formatShort, maxDate, startOfWeek } from "@/lib/dates";
import { kg, num, signed, dec } from "@/lib/format";
import { useJourney } from "@/lib/journey";
import { Chart } from "./lazy-chart";
import { MEASURES } from "./log-sheets";
import { Loaded, Segmented } from "./ui";

type Metric = "weight" | "kcal" | "protein" | "workout" | "size";
type Range = "7" | "30" | "all";

const weekLabel = (monday: string) => `${formatShort(monday)} – ${formatShort(addDays(monday, 6))}`;

export function MetricCharts() {
  const j = useJourney();
  const measurements = useMeasurements();
  const [metric, setMetric] = useState<Metric>("weight");
  const [range, setRange] = useState<Range>("30");
  const { profile: p, today } = j;
  const from = range === "all" ? p.start_date : addDays(today, 1 - Number(range));
  const days = dateRange(maxDate(from, p.start_date), today);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:justify-between">
        <Segmented
          label="Rentang waktu"
          value={range}
          onChange={setRange}
          options={[
            { value: "7", label: "7 hari" },
            { value: "30", label: "30 hari" },
            { value: "all", label: "Semua" },
          ]}
          className="sm:order-2"
        />
        <Segmented
          label="Jenis grafik"
          value={metric}
          onChange={setMetric}
          options={[
            { value: "weight", label: "Berat" },
            { value: "kcal", label: "Kalori" },
            { value: "protein", label: "Protein" },
            { value: "workout", label: "Olahraga" },
            { value: "size", label: "Ukuran" },
          ]}
        />
      </div>
      {metric === "weight" && (
        <Chart
          title="Perubahan berat badan"
          type="line"
          unit="kg"
          format={kg}
          rows={j.weights
            .filter((w) => w.log_date >= from)
            .map((w) => ({ date: w.log_date, weight: w.weight_kg }))}
          series={[{ key: "weight", label: "Berat", color: "var(--c-weight)" }]}
          empty="Catat berat badan untuk melihat perubahannya."
        />
      )}
      {metric === "kcal" && (
        <Chart
          title="Asupan kalori harian"
          type="bar"
          unit="kkal"
          format={num}
          rows={days.map((d) => ({ date: d, kcal: j.dayOf(d).kcal || null }))}
          series={[{ key: "kcal", label: "Kalori", color: "var(--c-kcal)" }]}
          target={{ value: p.kcal_min, label: "Target min." }}
          empty="Catat makanan di Nutrition untuk melihat asupan kalori."
        />
      )}
      {metric === "protein" && (
        <Chart
          title="Asupan protein harian"
          type="bar"
          unit="g"
          rows={days.map((d) => ({ date: d, protein: j.dayOf(d).protein || null }))}
          series={[{ key: "protein", label: "Protein", color: "var(--c-protein)" }]}
          target={{ value: p.protein_min, label: "Target min." }}
          empty="Catat makanan di Nutrition untuk melihat asupan protein."
        />
      )}
      {metric === "workout" && (
        <Chart
          title="Sesi olahraga selesai per minggu"
          type="bar"
          unit="sesi"
          format={num}
          max={7}
          labelOf={weekLabel}
          rows={[...new Set(days.map(startOfWeek))].map((monday) => ({
            date: monday,
            done: days.filter(
              (d) =>
                startOfWeek(d) === monday &&
                j.dayOf(d).sessions.some((s) => s.status === "completed"),
            ).length,
          }))}
          series={[{ key: "done", label: "Sesi selesai", color: "var(--c-weight)" }]}
          target={{ value: j.schedule.filter((s) => s.slot !== "rest").length, label: "Jadwal" }}
          empty="Selesaikan satu latihan untuk memulai grafik ini."
        />
      )}
      {metric === "size" && (
        <Loaded query={measurements}>
          {(rows) => {
            const first = (key: (typeof MEASURES)[number]["key"]) =>
              rows.find((r) => r[key] !== null)?.[key] ?? null;
            return (
              <>
                <p className="mb-2 text-sm text-muted">
                  Selisih dari pengukuran pertama, dalam cm.
                </p>
                <Chart
                  title="Perkembangan ukuran tubuh"
                  type="line"
                  unit="cm"
                  format={(n) => signed(n, dec)}
                  rows={rows
                    .filter((r) => r.log_date >= from)
                    .map((r) => ({
                      date: r.log_date,
                      ...Object.fromEntries(
                        MEASURES.map((m) => [
                          m.key,
                          r[m.key] === null ? null : Number((r[m.key]! - first(m.key)!).toFixed(1)),
                        ]),
                      ),
                    }))}
                  series={MEASURES.map((m) => ({ key: m.key, label: m.label, color: m.color }))}
                  empty="Catat ukuran tubuh di Progress. Cukup sekali dalam 2–4 minggu."
                />
              </>
            );
          }}
        </Loaded>
      )}
    </div>
  );
}
