import { Fragment, useId, useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatFull, formatShort } from "@/lib/dates";
import { dec, niceTicks } from "@/lib/format";
import { Empty } from "./ui";

export type Series = { key: string; label: string; color: string };
export type ChartRow = { date: string } & Record<string, number | string | null>;

/** Satu grafik, satu sumbu. Nilai yang sama selalu tersedia lewat tooltip dan tabel. */
export default function Chart({
  title,
  type,
  rows,
  series,
  unit,
  target,
  format = dec,
  max,
  labelOf = formatFull,
  empty,
}: {
  title: string;
  type: "line" | "bar";
  rows: ChartRow[];
  series: Series[];
  unit: string;
  target?: { value: number; label: string };
  format?: (n: number) => string;
  /** Batas atas sumbu bila rentangnya memang tetap, misalnya 7 hari seminggu. */
  max?: number;
  labelOf?: (date: string) => string;
  empty: string;
}) {
  const [table, setTable] = useState(false);
  const id = useId();
  const hasData = rows.some((r) => series.some((s) => typeof r[s.key] === "number"));
  if (!hasData) return <Empty art="chart" title="Belum ada data" body={empty} />;
  const values = rows.flatMap((r) =>
    series.map((s) => r[s.key]).filter((v) => typeof v === "number"),
  );
  const all = target ? [...values, target.value] : values;
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const ticks = niceTicks(type === "bar" ? 0 : lo, max ?? hi);

  return (
    <figure>
      {series.length > 1 && (
        <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span
                className="h-0.5 w-4 rounded-full"
                style={{ background: s.color }}
                aria-hidden
              />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      {table ? (
        <div
          className="max-h-64 overflow-auto"
          tabIndex={0}
          role="region"
          aria-label={`Tabel ${title}`}
        >
          <table className="w-full text-sm tabular-nums">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b text-left text-muted">
                <th className="py-2 pr-3 font-medium">Tanggal</th>
                {series.map((s) => (
                  <th key={s.key} className="py-2 pl-3 text-right font-medium">
                    {s.label} ({unit})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows
                .filter((r) => series.some((s) => typeof r[s.key] === "number"))
                .reverse()
                .map((r) => (
                  <tr key={r.date} className="border-b last:border-0">
                    <td className="py-2 pr-3">{labelOf(r.date)}</td>
                    {series.map((s) => (
                      <td key={s.key} className="py-2 pl-3 text-right">
                        {typeof r[s.key] === "number" ? format(r[s.key] as number) : "–"}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-56" role="img" aria-label={`Grafik ${title}`}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={rows}
              margin={{ top: 18, right: 10, bottom: 0, left: 0 }}
              accessibilityLayer
            >
              <defs>
                {series.map((s) => (
                  <linearGradient key={s.key} id={`${id}${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={s.color} stopOpacity={type === "bar" ? 1 : 0.32} />
                    <stop offset="1" stopColor={s.color} stopOpacity={type === "bar" ? 0.62 : 0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis
                dataKey="date"
                tickFormatter={formatShort}
                tick={{ fill: "var(--muted)", fontSize: 12 }}
                stroke="var(--line)"
                tickLine={false}
                minTickGap={28}
                padding={type === "line" ? { left: 8, right: 8 } : undefined}
              />
              <YAxis
                domain={[ticks[0], ticks.at(-1)!]}
                ticks={ticks}
                interval={0}
                tickFormatter={(v: number) => format(v)}
                tick={{ fill: "var(--muted)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              {target && (
                <ReferenceLine
                  y={target.value}
                  stroke="var(--muted)"
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                  ifOverflow="extendDomain"
                  label={{
                    value: `${target.label} ${format(target.value)}`,
                    position: "insideTopLeft",
                    dy: -18,
                    fill: "var(--muted)",
                    fontSize: 12,
                  }}
                />
              )}
              <Tooltip
                cursor={
                  type === "bar"
                    ? { fill: "var(--sunken)" }
                    : { stroke: "var(--muted)", strokeWidth: 1 }
                }
                isAnimationActive={false}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <div className="rounded-2xl border bg-card px-3.5 py-2.5 text-sm shadow-e2">
                      <p className="mb-1 text-xs text-muted">{labelOf(String(label))}</p>
                      {payload
                        .filter((p) => p.type !== "none")
                        .map((p) => (
                          <p key={String(p.dataKey)} className="flex items-center gap-2">
                            <span
                              className="h-0.5 w-3 rounded-full"
                              style={{ background: String(p.color) }}
                              aria-hidden
                            />
                            <strong>
                              {format(Number(p.value))} {unit}
                            </strong>
                            {series.length > 1 && <span className="text-muted">{p.name}</span>}
                          </p>
                        ))}
                    </div>
                  ) : null
                }
              />
              {series.map((s) =>
                type === "bar" ? (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    fill={`url(#${id}${s.key})`}
                    maxBarSize={24}
                    radius={[8, 8, 0, 0]}
                    isAnimationActive="auto"
                    animationDuration={900}
                  />
                ) : (
                  <Fragment key={s.key}>
                    {series.length === 1 && (
                      <Area
                        dataKey={s.key}
                        type="monotone"
                        stroke="none"
                        fill={`url(#${id}${s.key})`}
                        connectNulls
                        tooltipType="none"
                        activeDot={false}
                        isAnimationActive="auto"
                        animationDuration={1100}
                      />
                    )}
                    <Line
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color}
                      strokeWidth={3}
                      strokeLinecap="round"
                      type="monotone"
                      connectNulls
                      dot={
                        values.length <= 16
                          ? { r: 4, fill: s.color, stroke: "var(--card)", strokeWidth: 2 }
                          : false
                      }
                      activeDot={{ r: 6, stroke: "var(--card)", strokeWidth: 3 }}
                      isAnimationActive="auto"
                      animationDuration={1100}
                    />
                  </Fragment>
                ),
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
      <button
        type="button"
        onClick={() => setTable((v) => !v)}
        className="mt-1 min-h-11 text-sm font-semibold text-brand-ink"
      >
        {table ? "Lihat grafik" : "Lihat tabel"}
      </button>
    </figure>
  );
}
