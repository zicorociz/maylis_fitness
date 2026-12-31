import { Component, lazy, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router";
import { Shell } from "./components/shell";
import { Button, Empty, PageSkeleton } from "./components/ui";
import { useAuth } from "./lib/auth";
import { isConfigured } from "./lib/supabase";
import { AuthPage, NewPasswordPage } from "./pages/auth";
import { DashboardPage } from "./pages/dashboard";
import { NutritionPage } from "./pages/nutrition";
import { OnboardingPage } from "./pages/onboarding";

const FoodsPage = lazy(() => import("./pages/foods"));
const HabitsPage = lazy(() => import("./pages/habits"));
const ProfilePage = lazy(() => import("./pages/profile"));
const ProgramPage = lazy(() => import("./pages/program"));
const ProgressPage = lazy(() => import("./pages/progress"));
const RemindersPage = lazy(() => import("./pages/reminders"));
const ReportPage = lazy(() => import("./pages/report"));
const SessionPage = lazy(() => import("./pages/session"));
const WorkoutPage = lazy(() => import("./pages/workout"));

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Empty
        art="rain"
        title="Halaman gagal dimuat"
        body="Catatan yang sudah tersimpan tetap aman di database. Muat ulang untuk melanjutkan."
        action={<Button onClick={() => location.reload()}>Muat ulang</Button>}
      />
    );
  }
}

export function App() {
  const { session, loading, recovering } = useAuth();
  if (!isConfigured)
    return (
      <Empty
        title="Supabase belum dikonfigurasi"
        body="Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di .env.local, lalu jalankan ulang. Langkahnya ada di README."
      />
    );
  if (loading)
    return (
      <div className="mx-auto max-w-5xl p-6">
        <PageSkeleton />
      </div>
    );
  if (session && recovering) return <NewPasswordPage />;
  if (!session)
    return (
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route element={<Shell />}>
          <Route index element={<DashboardPage />} />
          <Route path="nutrition" element={<NutritionPage />} />
          <Route path="nutrition/foods" element={<FoodsPage />} />
          <Route path="workout" element={<WorkoutPage />} />
          <Route path="workout/:id" element={<SessionPage />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="report" element={<ReportPage />} />
          <Route path="habits" element={<HabitsPage />} />
          <Route path="program" element={<ProgramPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="reminders" element={<RemindersPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}
