import { Activity, Dumbbell, LayoutDashboard, UserRound, UtensilsCrossed } from "lucide-react";
import { Suspense, useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { useReminderLoop } from "@/hooks/use-reminder-loop";
import { JourneyProvider } from "@/lib/journey";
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

export function Shell() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r bg-card p-4 lg:block">
        <Logo className="mb-8 px-2 pt-2" />
        <nav aria-label="Menu utama" className="space-y-1">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) =>
                cx(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold transition",
                  isActive
                    ? "bg-brand-soft text-brand-ink"
                    : "text-muted hover:bg-sunken hover:text-ink",
                )
              }
            >
              <n.icon className="size-5" aria-hidden />
              {n.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="mx-auto max-w-5xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-28 sm:px-6 lg:pt-8 lg:pb-12">
        <JourneyProvider>
          <ReminderLoop />
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </JourneyProvider>
      </main>
      <nav
        aria-label="Menu utama"
        className="fixed inset-x-0 bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) =>
                cx(
                  "flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold",
                  isActive ? "text-brand-ink" : "text-muted",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cx(
                      "grid h-7 w-12 place-items-center rounded-full transition",
                      isActive && "bg-brand-soft",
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
