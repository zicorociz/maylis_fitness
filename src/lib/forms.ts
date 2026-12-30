import { z } from "zod";
import { dec, parseNumber } from "./format";

/** Angka dari input teks; menerima koma desimal. */
export function zNumber(
  label: string,
  min: number,
  max: number,
  options: { integer?: boolean } = {},
) {
  return z.string().transform((raw, ctx) => {
    const value = parseNumber(raw);
    const fail = (message: string) => {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    };
    if (value === null)
      return fail(raw.trim() ? `${label} harus berupa angka.` : `${label} wajib diisi.`);
    if (options.integer && !Number.isInteger(value)) return fail(`${label} harus bilangan bulat.`);
    if (value < min || value > max)
      return fail(`${label} harus antara ${dec(min)} dan ${dec(max)}.`);
    return value;
  });
}

export function zOptionalNumber(
  label: string,
  min: number,
  max: number,
  options: { integer?: boolean } = {},
) {
  const inner = zNumber(label, min, max, options);
  return z.string().transform((raw, ctx) => {
    if (!raw.trim()) return null;
    const r = inner.safeParse(raw);
    if (r.success) return r.data;
    ctx.addIssue({ code: "custom", message: r.error.issues[0].message });
    return z.NEVER;
  });
}

export const zText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} wajib diisi.`).max(max, `${label} maksimal ${max} karakter.`);

export type FormErrors = Record<string, string>;

export function readForm<S extends z.ZodType>(
  schema: S,
  form: HTMLFormElement,
): { data: z.output<S>; errors: null } | { data: null; errors: FormErrors } {
  const raw = Object.fromEntries(
    [...new FormData(form).entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]),
  );
  const result = schema.safeParse(raw);
  if (result.success) return { data: result.data, errors: null };
  const errors: FormErrors = {};
  for (const issue of result.error.issues)
    errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return { data: null, errors };
}
