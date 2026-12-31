import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  MotionConfig,
  animate,
  useInView,
  useReducedMotion,
} from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useOutlet } from "react-router";
import { DUR, EASE_OUT, rise, sequence } from "@/lib/motion";

/** Hanya fitur animasi DOM yang dimuat, dan pilihan "kurangi gerakan" di perangkat selalu dihormati. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/** Muncul sekali saat masuk layar. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -6% 0px" }}
      transition={{ duration: DUR.base, ease: EASE_OUT, delay }}
    >
      {children}
    </m.div>
  );
}

/** Anak-anaknya (StaggerItem) muncul berurutan. */
export function Stagger({
  children,
  className,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "ul";
}) {
  const Tag = m[as];
  return (
    <Tag
      className={className}
      variants={sequence}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "0px 0px -6% 0px" }}
    >
      {children}
    </Tag>
  );
}
export function StaggerItem({
  children,
  className,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li";
}) {
  const Tag = m[as];
  return (
    <Tag className={className} variants={rise}>
      {children}
    </Tag>
  );
}

/** Angka berjalan ke nilai baru. Pembaca layar selalu mendapat nilai akhirnya. */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(still ? value : value * 0.9);
  const from = useRef(shown);
  useEffect(() => {
    if (still) return;
    const run = animate(from.current, value, {
      duration: DUR.slow,
      ease: EASE_OUT,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => run.stop();
  }, [value, still]);
  return <>{format(still ? value : shown)}</>;
}

/**
 * Pembungkus gerak yang berulang terus. Begitu keluar layar, semua animasi CSS di dalamnya
 * dijeda supaya tidak memakan baterai.
 */
export function Ambient({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { margin: "80px" });
  return (
    <div
      ref={ref}
      aria-hidden
      data-idle={visible ? undefined : ""}
      className={className}
      style={style}
    >
      {children}
    </div>
  );
}

/** Perpindahan halaman: yang lama memudar cepat, yang baru masuk. Rute dan datanya tidak berubah. */
export function PageTransition() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
      <m.div
        key={pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.32, ease: EASE_OUT } }}
        exit={{ opacity: 0, transition: { duration: DUR.tap } }}
      >
        {outlet}
      </m.div>
    </AnimatePresence>
  );
}
