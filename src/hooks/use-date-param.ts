import { useSearchParams } from "react-router";
import type { ISODate } from "@/lib/dates";

/** Tanggal yang sedang dilihat disimpan di URL (?date=) dan tidak pernah melewati hari ini. */
export function useDateParam(today: ISODate): [ISODate, (d: ISODate) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get("date");
  const valid =
    raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(raw)) && raw <= today;
  return [valid ? raw : today, (d) => setParams(d === today ? {} : { date: d }, { replace: true })];
}
