import { Activity, Dumbbell, LayoutDashboard, UserRound, UtensilsCrossed } from "lucide-react";
import { Suspense } from "react";
import { NavLink, useLocation } from "react-router";
import { useReminderLoop } from "@/hooks/use-reminder-loop";
import { JourneyProvider } from "@/lib/journey";
import { Sidebar } from "./art/sidebar-art";
import { PageTransition } from "./motion";
import { cx, PageSkeleton } from "./ui";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/nutrition", label: "Nutrition", icon: UtensilsCrossed },
  { to: "/workout", label: "Workout", icon: Dumbbell },
  { to: "/progress", label: "Progress", icon: Activity },
  { to: "/profile", label: "Profile", icon: UserRound },
];

function ReminderLoop() {
  useReminderLoop();
  return null;
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("flex items-center gap-2.5 font-extrabold tracking-tight", className)}>
      <img src="/icon.svg" alt="" className="size-8 rounded-lg" />
      MyBody Journey
    </span>
  );
}

const isActive = (to: string, path: string) =>
  to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`);

/** Latar yang bergerak sangat pelan di belakang seluruh aplikasi. */
export const Aura = () => (
  <div className="aura" aria-hidden>
    <i />
    <i />
  </div>
);

export function Shell() {
  const { pathname } = useLocation();
  const index = NAV.findIndex((n) => isActive(n.to, pathname));
  const marker = { "--at": Math.max(0, index) } as React.CSSProperties;
  return (
    <div className="lg:pl-64">
      <Aura />
      <aside className="fixed inset-y-3 left-3 hidden w-58 overflow-hidden rounded-[32px] border border-line/60 bg-glass p-4 shadow-e1 backdrop-blur-md lg:block">
        <Logo className="mb-8 px-2 pt-2" />
        <nav aria-label="Menu utama" className="relative space-y-1" style={marker}>
          {index >= 0 && (
            <span
              aria-hidden
              className="nav-marker absolute inset-x-0 top-0 h-12 rounded-2xl bg-linear-to-r from-brand to-[color-mix(in_oklab,var(--brand),var(--brand-lit)_55%)] shadow-brand"
            />
          )}
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive: active }) =>
                cx(
                  "group relative flex h-12 items-center gap-3 rounded-2xl px-3.5 font-semibold transition-colors duration-300",
                  active ? "text-on-brand" : "text-muted hover:text-ink",
                )
              }
            >
              <n.icon
                className="size-5 transition-transform duration-300 group-hover:scale-115 group-hover:-rotate-6"
                aria-hidden
              />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <Sidebar />
      </aside>
      <main className="mx-auto max-w-5xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-32 sm:px-6 lg:pt-8 lg:pb-12">
        <JourneyProvider>
          <ReminderLoop />
          <Suspense fallback={<PageSkeleton />}>
            <PageTransition />
          </Suspense>
        </JourneyProvider>
      </main>
      <nav
        aria-label="Menu utama"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto max-w-lg rounded-[26px] border border-line/60 bg-glass shadow-e2 backdrop-blur-lg lg:hidden"
      >
        <div className="relative grid grid-cols-5" style={marker}>
          {index >= 0 && (
            <span
              aria-hidden
              className="tab-marker absolute top-1.5 left-0 grid w-1/5 place-items-center"
            >
              <span className="h-8 w-13 rounded-full bg-linear-to-b from-[color-mix(in_oklab,var(--brand),var(--brand-lit)_55%)] to-brand shadow-brand" />
            </span>
          )}
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive: active }) =>
                cx(
                  "press relative flex min-h-16 flex-col items-center justify-start gap-0.5 pt-1.5 text-[11px] font-semibold",
                  active ? "text-brand-ink" : "text-muted",
                )
              }
            >
              {({ isActive: active }) => (
                <>
                  <span
                    className={cx(
                      "grid h-8 w-13 place-items-center transition-colors duration-300",
                      active && "text-on-brand",
                    )}
                  >
                    <n.icon className="size-5" aria-hidden />
                  </span>
                  {n.label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
