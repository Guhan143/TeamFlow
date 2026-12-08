import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { authService } from "./services/authService";
import { useAuthStore } from "./stores/authStore";
import { useThemeStore } from "./stores/themeStore";

// =============================================
// ROLE-BASED ROUTES
// =============================================

import ProtectedRoute from "./routes/ProtectedRoute";
import AdminRoute from "./routes/AdminRoute";
import ManagerRoute from "./routes/ManagerRoute";
import MemberRoute from "./routes/MemberRoute";
import TeamLeaderRoute from "./routes/TeamLeaderRoute";

// =============================================
// AUTHENTICATION
// =============================================

import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";

// =============================================
// LAYOUTS
// =============================================

import AppLayout from "./layouts/AppLayout";
import ManagerLayout from "./manager/ManagerLayout";
import MemberLayout from "./member/MemberLayout";
import TeamLeaderLayout from "./teamLeader/TeamLeaderLayout";

// =============================================
// ADMIN PAGES
// =============================================

import DashboardPage from "./pages/dashboard/DashboardPage";
import UsersPage from "./pages/users/UsersPage";
import TeamPage from "./pages/teams/TeamPage";
import ProjectPage from "./pages/projects/ProjectPage";
import Skills from "./pages/Skills/Skills";
import TaskPage from "./pages/tasks/tasks";
import AnalyticsPage from "./pages/analytics/AnalyticsPage";
import NotificationPage from "./pages/notifications/NotificationPage";
import AllocationPage from "./pages/allocations/AllocationPage";
import ReportsPage from "./pages/reports/ReportsPage";
import Designations from "./pages/Designations/Designations";
import DepartmentsPage from "./pages/departments/DepartmentsPage";
import SettingsPage from "./pages/settings/SettingsPage";

// Admin Submissions
import AdminSubmissions from "./pages/submissions/AdminSubmissions";

// =============================================
// MANAGER PAGES
// =============================================

import ManagerDashboard from "./manager/pages/dashboard/ManagerDashboard";
import ManagerProjects from "./manager/pages/projects/ManagerProjects";
import ManagerTeams from "./manager/pages/teams/ManagerTeams";
import ManagerTasks from "./manager/pages/tasks/ManagerTasks";
import ManagerMembers from "./manager/pages/members/ManagerMembers";
import ManagerReviews from "./manager/pages/reviews/ManagerReviews";
import ManagerAnalytics from "./manager/pages/analytics/ManagerAnalytics";
import ManagerReports from "./manager/pages/reports/ManagerReports";
import ManagerNotifications from "./manager/pages/notifications/ManagerNotifications";

// Manager Submissions
import ManagerSubmissions from "./manager/pages/submissions/ManagerSubmissions";

// =============================================
// MEMBER PAGES
// =============================================

import MemberDashboard from "./member/pages/dashboard/MemberDashboard";
import MemberProjects from "./member/pages/projects/MemberProjects";
import MemberTasks from "./member/pages/tasks/MemberTasks";
import MemberNotifications from "./member/pages/notifications/MemberNotifications";
import MemberProfile from "./member/pages/profile/MemberProfile";
import MemberSettings from "./member/pages/settings/MemberSettings";

// Member Submissions
import MemberSubmissions from "./member/pages/submissions/MemberSubmissions";

// =============================================
// TEAM LEADER PAGES
// =============================================

import TeamLeaderDashboard from "./teamLeader/pages/dashboard/TeamLeaderDashboard";
import TeamLeaderProjects from "./teamLeader/pages/projects/TeamLeaderProjects";
import TeamLeaderTeam from "./teamLeader/pages/team/TeamLeaderTeam";
import TeamLeaderTasks from "./teamLeader/pages/tasks/TeamLeaderTasks";
import TeamLeaderCompletionReviews from "./teamLeader/pages/reviews/TeamLeaderCompletionReviews";
// Team Leader Submissions
import TeamLeaderSubmissions from "./teamLeader/pages/submissions/TeamLeaderSubmissions";
import TLNotifications from "./teamLeader/pages/notifications/TLNotifications";
import TLProfile from "./teamLeader/pages/profile/TLProfile";
import TLSettings from "./teamLeader/pages/settings/TLSettings";

// =============================================
// TEAM LEADER PLACEHOLDER
// =============================================

function TeamLeaderModulePlaceholder({ title }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold text-[var(--tf-primary)]">
          Team Leader Workspace
        </p>

        <h1 className="mt-1 text-2xl font-bold text-[var(--tf-text)]">
          {title}
        </h1>

        <p className="mt-2 text-sm text-[var(--tf-muted)]">
          Lead your team, manage assigned work and track project progress.
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-8">
        <p className="text-sm font-medium text-[var(--tf-text)]">
          {title} module
        </p>

        <p className="mt-2 text-sm text-[var(--tf-muted)]">
          This page is ready for its Team Leader-specific implementation.
        </p>
      </div>
    </div>
  );
}

// =============================================
// ROLE-BASED DASHBOARD REDIRECT
// =============================================

function RoleDashboardRedirect() {
  const user = useAuthStore((state) => state.user);

  switch (user?.role) {
    case "admin":
      return <Navigate to="/dashboard" replace />;

    case "team_manager":
      return <Navigate to="/manager/dashboard" replace />;

    case "team_leader":
      return <Navigate to="/team-leader/dashboard" replace />;

    case "member":
      return <Navigate to="/member/dashboard" replace />;

    default:
      return <Navigate to="/login" replace />;
  }
}

// =============================================
// APPLICATION
// =============================================

function App() {
  const theme = useThemeStore((state) => state.theme);

  // -------------------------------------------
  // Apply selected theme
  // -------------------------------------------

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // -------------------------------------------
  // Restore and validate authentication session
  // -------------------------------------------

  useEffect(() => {
    const initializeSession = async () => {
      const authState = useAuthStore.getState();

      if (authState.isInitialized || authState.isInitializing) {
        return;
      }

      authState.setInitializing(true);

      if (!authState.token) {
        authState.logout();
        useAuthStore.getState().setInitialized();
        return;
      }

      try {
        const user = await authService.getCurrentUser();

        if (!user.is_active) {
          authState.logout();
          return;
        }

        authState.setUser(user);
      } catch (error) {
        console.error("Session validation failed:", error);
        authState.logout();
      } finally {
        useAuthStore.getState().setInitialized();
      }
    };

    initializeSession();
  }, []);

  // -------------------------------------------
  // APPLICATION ROUTES
  // -------------------------------------------

  return (
    <BrowserRouter>
      <Routes>
        {/* PUBLIC ROUTES */}

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* PROTECTED APPLICATION */}

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<RoleDashboardRedirect />} />

          {/* =====================================
              ADMIN APPLICATION
          ====================================== */}

          <Route element={<AdminRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />

              <Route path="/users" element={<UsersPage />} />
              <Route path="/departments" element={<DepartmentsPage />} />
              <Route path="/designations" element={<Designations />} />
              <Route path="/skills" element={<Skills />} />

              <Route path="/teams" element={<TeamPage />} />
              <Route path="/projects" element={<ProjectPage />} />
              <Route path="/tasks" element={<TaskPage />} />

              <Route path="/submissions" element={<AdminSubmissions />} />

              <Route path="/allocations" element={<AllocationPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/notifications" element={<NotificationPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* =====================================
              MANAGER APPLICATION
          ====================================== */}

          <Route element={<ManagerRoute />}>
            <Route element={<ManagerLayout />}>
              <Route
                path="/manager"
                element={<Navigate to="/manager/dashboard" replace />}
              />

              <Route path="/manager/dashboard" element={<ManagerDashboard />} />

              <Route path="/manager/projects" element={<ManagerProjects />} />

              <Route path="/manager/teams" element={<ManagerTeams />} />
              <Route path="/manager/tasks" element={<ManagerTasks />} />
              <Route path="/manager/members" element={<ManagerMembers />} />
              <Route path="/manager/reviews" element={<ManagerReviews />} />

              <Route
                path="/manager/submissions"
                element={<ManagerSubmissions />}
              />

              <Route path="/manager/analytics" element={<ManagerAnalytics />} />

              <Route path="/manager/reports" element={<ManagerReports />} />

              <Route
                path="/manager/notifications"
                element={<ManagerNotifications />}
              />

              <Route path="/manager/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* =====================================
              MEMBER APPLICATION
          ====================================== */}

          <Route element={<MemberRoute />}>
            <Route element={<MemberLayout />}>
              <Route
                path="/member"
                element={<Navigate to="/member/dashboard" replace />}
              />

              <Route path="/member/dashboard" element={<MemberDashboard />} />

              <Route path="/member/projects" element={<MemberProjects />} />

              <Route path="/member/tasks" element={<MemberTasks />} />

              <Route
                path="/member/submissions"
                element={<MemberSubmissions />}
              />

              <Route
                path="/member/notifications"
                element={<MemberNotifications />}
              />

              <Route path="/member/profile" element={<MemberProfile />} />

              <Route path="/member/settings" element={<MemberSettings />} />
            </Route>
          </Route>

          {/* =====================================
              TEAM LEADER APPLICATION
          ====================================== */}

          <Route element={<TeamLeaderRoute />}>
            <Route element={<TeamLeaderLayout />}>
              <Route
                path="/team-leader"
                element={<Navigate to="/team-leader/dashboard" replace />}
              />

              <Route
                path="/team-leader/dashboard"
                element={<TeamLeaderDashboard />}
              />

              <Route
                path="/team-leader/projects"
                element={<TeamLeaderProjects />}
              />

              <Route path="/team-leader/team" element={<TeamLeaderTeam />} />

              <Route path="/team-leader/tasks" element={<TeamLeaderTasks />} />

              <Route
                path="/team-leader/submissions"
                element={<TeamLeaderSubmissions />}
              />

              <Route
                path="/team-leader/reviews"
                element={<TeamLeaderCompletionReviews />}
              />

              <Route
                path="/team-leader/notifications"
                element={<TLNotifications />}
              />

              <Route path="/team-leader/profile" element={<TLProfile />} />

              <Route path="/team-leader/settings" element={<TLSettings />} />
            </Route>
          </Route>
        </Route>

        {/* UNKNOWN ROUTES */}

        <Route path="*" element={<RoleDashboardRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
