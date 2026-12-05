
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  UsersRound,
  FolderKanban,
  CheckSquare,
  ChartNoAxesCombined,
  Bell,
  Settings,
  X,
  Workflow,
  FileBarChart,
} from "lucide-react";

import { useAuthStore } from "../../stores/authStore";

const navigation = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    roles: ["admin", "team_manager", "team_leader", "member"],
  },
  {
    label: "Users",
    path: "/users",
    icon: Users,
    roles: ["admin"],
  },
  {
    label: "Teams",
    path: "/teams",
    icon: UsersRound,
    roles: ["admin", "team_manager", "team_leader", "member"],
  },
  {
    label: "Projects",
    path: "/projects",
    icon: FolderKanban,
    roles: ["admin", "team_manager", "team_leader", "member"],
  },
  {
    label: "Tasks",
    path: "/tasks",
    icon: CheckSquare,
    roles: ["admin", "team_manager", "team_leader", "member"],
  },
  {
    label: "Analytics",
    path: "/analytics",
    icon: ChartNoAxesCombined,
    roles: ["admin", "team_manager", "team_leader", "member"],
  },
  {
    label: "Reports",
    path: "/reports",
    icon: FileBarChart,
    roles: ["admin", "team_manager", "team_leader", "member"],
  },
  {
    label: "Notifications",
    path: "/notifications",
    icon: Bell,
    roles: ["admin", "team_manager", "team_leader", "member"],
  },
  {
    label: "Allocations",
    path: "/allocations",
    icon: Users,
    roles: ["admin", "team_manager", "team_leader", "member"],
  },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const user = useAuthStore((state) => state.user);

  const userRole = user?.role;

  const visibleNavigation = navigation.filter((item) =>
    item.roles.includes(userRole),
  );

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[var(--tf-border)] bg-[var(--tf-surface)] transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-20 items-center justify-between border-b border-[var(--tf-border)] px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)] p-2 text-white">
              <Workflow size={22} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight">
                TeamFlow
              </h1>
              <p className="text-xs text-[var(--tf-muted)]">
                Workspace
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)] lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-4 pt-6">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--tf-muted)]">
            Workspace
          </p>

          <nav className="space-y-1">
            {visibleNavigation.map(({ label, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]"
                      : "text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
                  }`
                }
              >
                <Icon size={18} strokeWidth={1.9} />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--tf-border)] p-4">
          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                isActive
                  ? "bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]"
                  : "text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)]"
              }`
            }
          >
            <Settings size={18} />
            Settings
          </NavLink>

          <p className="mt-4 px-3 text-xs text-[var(--tf-muted)]">
            TeamFlow v1.0
          </p>
        </div>
      </aside>
    </>
  );
}
