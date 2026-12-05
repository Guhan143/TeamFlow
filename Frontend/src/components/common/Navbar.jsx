import { useEffect, useState } from "react";
import {
  Menu,
  Moon,
  Sun,
  Bell,
  LogOut,
  CalendarDays,
  Clock,
} from "lucide-react";

import { Link, useLocation, useNavigate } from "react-router-dom";

import { useThemeStore } from "../../stores/themeStore";
import { useAuthStore } from "../../stores/authStore";

const pageTitles = {
  "/dashboard": "Dashboard",
  "/users": "User Management",
  "/teams": "Team Management",
  "/projects": "Project Management",
  "/tasks": "Task Management",
  "/allocations": "Resource Allocations",
  "/analytics": "Analytics",
  "/reports": "Reports",
  "/notifications": "Notifications",
  "/settings": "Settings",
};

const formatRole = (role = "") =>
  role
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("") || "U";

export default function Navbar({ onMenuClick }) {
  const { theme, toggleTheme } = useThemeStore();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const userName = user?.name || "User";
  const userEmail = user?.email || "";
  const userRole =
    user?.role
      ?.replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase()) || "Member";

  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  const location = useLocation();
  const navigate = useNavigate();

  const [currentTime, setCurrentTime] = useState(new Date());

  // Update date and time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Indian Standard Time formatting
  const currentDate = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(currentTime);

  const formattedTime = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(currentTime);

  const pageTitle = pageTitles[location.pathname] || "Workspace";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-3 border-b border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3 sm:px-6 lg:px-8">
      {/* Left Section */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)] lg:hidden"
        >
          <Menu size={21} />
        </button>

        <div>
          <h2 className="text-lg font-semibold">{pageTitle}</h2>

          <p className="hidden text-xs text-[var(--tf-muted)] sm:block">
            Welcome to your workspace
          </p>
        </div>
      </div>

      {/* Center Section - Date & Time */}
      <div className="hidden items-center gap-4 xl:flex">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-[var(--tf-primary)]/10 p-2 text-[var(--tf-primary)]">
            <CalendarDays size={17} />
          </div>

          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--tf-muted)]">
              Today
            </p>

            <p className="text-sm font-semibold">{currentDate}</p>
          </div>
        </div>

        <div className="h-9 w-px bg-[var(--tf-border)]" />

        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-[var(--tf-primary)]/10 p-2 text-[var(--tf-primary)]">
            <Clock size={17} />
          </div>

          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--tf-muted)]">
              Current Time
            </p>

            <p className="text-sm font-semibold tabular-nums">
              {formattedTime}
            </p>
          </div>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          title="Toggle theme"
          className="rounded-lg border border-[var(--tf-border)] p-2.5 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)]"
        >
          {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        {/* Notifications */}
        <Link
          to="/notifications"
          aria-label="View notifications"
          className="relative rounded-lg border border-[var(--tf-border)] p-2.5 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)]"
        >
          <Bell size={18} />
        </Link>

        {/* User Profile */}
        <div className="ml-1 flex items-center gap-2 border-l border-[var(--tf-border)] pl-3 sm:pl-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-sm font-semibold text-[var(--tf-primary)]">
            {userInitials || "U"}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold">{userName}</p>
            <p className="text-xs text-[var(--tf-muted)]">{userRole}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg px-3 py-2 text-sm font-medium text-red-500 hover:bg-red-500/10"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
