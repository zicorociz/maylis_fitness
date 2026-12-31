import { lazy, Suspense, type ComponentProps } from "react";
import type ChartType from "./chart";

const Inner = lazy(() => import("./chart"));

/** Pustaka grafik dimuat terpisah supaya pencatatan harian tetap cepat dibuka. */
export const Chart = (props: ComponentProps<typeof ChartType>) => (
  <Suspense
    fallback={<div className="shimmer h-56 rounded-3xl" role="status" aria-label="Memuat grafik" />}
  >
    <Inner {...props} />
  </Suspense>
);
