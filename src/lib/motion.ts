/**
 * Satu sumber untuk durasi, easing, dan pola gerak. Ubah di sini supaya seluruh aplikasi ikut.
 * Penjelasan lengkapnya ada di docs/motion.md.
 */
export const DUR = { tap: 0.12, quick: 0.2, base: 0.5, slow: 0.9, walk: 2.6 } as const;

/** Cepat di awal lalu mendarat pelan: dipakai semua elemen yang masuk. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
/** Simetris: dipakai gerak yang berpindah dari satu posisi ke posisi lain. */
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

export const SPRING = { type: "spring", stiffness: 420, damping: 26 } as const;
export const SOFT_SPRING = { stiffness: 60, damping: 18, mass: 0.6 } as const;

/** Jarak waktu antarelemen yang muncul berurutan. */
export const STAGGER = 0.07;

export const rise = {
  hidden: { opacity: 0, y: 18 },
  shown: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE_OUT } },
};
export const sequence = {
  hidden: {},
  shown: { transition: { staggerChildren: STAGGER } },
};
