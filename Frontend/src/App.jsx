import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { authService } from "./services/authService";
import { useAuthStore } from "./stores/authStore";
import { useThemeStore } from "./stores/themeStore";

import ProtectedRoute from "./routes/ProtectedRoute";
import AdminRoute from "./routes/AdminRoute";

import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";

import AppLayout from "./layouts/AppLayout";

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

// Add
import SettingsPage from "./pages/settings/SettingsPage";
function App() {
  const theme = useThemeStore((state) => state.theme);

  // Apply theme
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");

    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Restore and validate authentication session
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

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            {/* Dashboard */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            <Route path="/dashboard" element={<DashboardPage />} />

            {/* Admin Management */}
            <Route element={<AdminRoute />}>
              <Route path="/users" element={<UsersPage />} />

              <Route path="departments" element={<DepartmentsPage />} />

              <Route path="designations" element={<Designations />} />

              <Route path="skills" element={<Skills />} />
            </Route>

            {/* Team Management */}
            <Route path="/teams" element={<TeamPage />} />

            {/* Project Management */}
            <Route path="/projects" element={<ProjectPage />} />

            {/* Task Management */}
            <Route path="/tasks" element={<TaskPage />} />

            {/* Resource Allocation */}
            <Route path="/allocations" element={<AllocationPage />} />

            {/* Analytics */}
            <Route path="/analytics" element={<AnalyticsPage />} />

            {/* Reports */}
            <Route path="/reports" element={<ReportsPage />} />

            {/* Notifications */}
            <Route path="/notifications" element={<NotificationPage />} />

            {/* Settings */}
            {/* Settings */}
<Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
