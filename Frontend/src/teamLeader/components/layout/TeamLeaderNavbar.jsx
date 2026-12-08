
import { useEffect, useState } from "react";
import {
  Menu,
  Moon,
  Sun,
  Bell,
  LogOut,
  CalendarDays,
  Clock,
  ChevronDown,
  Mail,
  Phone,
  Building2,
  BriefcaseBusiness,
  IdCard,
  Settings,
  UserRound,
} from "lucide-react";

import { Link, useLocation, useNavigate } from "react-router-dom";
import { useThemeStore } from "../../../stores/themeStore";
import { useAuthStore } from "../../../stores/authStore";

const pageTitles = {
  "/team-leader/dashboard": "Team Leader Dashboard",
  "/team-leader/projects": "My Projects",
  "/team-leader/team": "My Team",
  "/team-leader/tasks": "Tasks",
  "/team-leader/submissions": "Task Submissions",
  "/team-leader/reviews": "Completion Reviews",
  "/team-leader/notifications": "Notifications",
  "/team-leader/profile": "My Profile",
  "/team-leader/settings": "Settings",
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("") || "TL";

const formatRole = (role = "") =>
  role
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const readValue = (value) => {
  if (!value) return "";

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  return value.name || value.title || "";
};

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

const iconButton =
  "flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--tf-border)] text-[var(--tf-muted)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--tf-primary)]/30 hover:bg-[var(--tf-primary)]/5 hover:text-[var(--tf-primary)] active:translate-y-0 active:scale-95";

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null;

  return (
    <div className="flex items-start gap-3 px-4 py-2 transition-colors hover:bg-[var(--tf-surface-secondary)]">
      <Icon
        size={15}
        className="mt-0.5 shrink-0 text-[var(--tf-muted)]"
      />

      <div className="min-w-0">
        <p className="text-[10px] font-medium text-[var(--tf-muted)]">
          {label}
        </p>

        <p className="truncate text-xs font-semibold text-[var(--tf-text)]">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function TeamLeaderNavbar({ onMenuClick }) {
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const location = useLocation();
  const navigate = useNavigate();

  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!profileOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [profileOpen]);

  const pageTitle =
    pageTitles[location.pathname] || "Team Leader Workspace";

  const userName =
    user?.full_name || user?.name || user?.email || "Team Leader";

  const userEmail = user?.email || "";
  const userRole = formatRole(user?.role || "team_leader");

  const department = readValue(user?.department);
  const designation = readValue(user?.designation);
  const phone = user?.phone || user?.mobile || "";
  const employeeId = user?.employee_id || user?.employeeId || "";

  const isLight = theme === "light";

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="tf-anim-header sticky top-0 z-30 border-b border-[var(--tf-border)] bg-[var(--tf-surface)]/95 backdrop-blur-xl">
      <div className="flex min-h-[76px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation"
            className="rounded-xl p-2.5 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] active:scale-90 lg:hidden"
          >
            <Menu size={21} />
          </button>

          <div key={pageTitle} className="tf-anim-up min-w-0">
            <h2 className="truncate text-lg font-bold tracking-tight text-[var(--tf-text)] sm:text-xl">
              {pageTitle}
            </h2>

            <p className="mt-0.5 hidden text-xs text-[var(--tf-muted)] sm:block">
              Lead your team and manage project activities.
            </p>
          </div>
        </div>

        {/* Date and time */}
        <div className="hidden items-center gap-5 xl:flex">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              <CalendarDays size={17} />
            </div>

            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-[var(--tf-muted)]">
                Today
              </p>

              <p className="mt-0.5 text-xs font-semibold text-[var(--tf-text)]">
                {dateFormatter.format(currentTime)}
              </p>
            </div>
          </div>

          <div className="h-8 w-px bg-[var(--tf-border)]" />

          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <Clock size={17} />
            </div>

            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-[var(--tf-muted)]">
                Local Time · IST
              </p>

              <p className="mt-0.5 min-w-[84px] text-xs font-semibold tabular-nums text-[var(--tf-text)]">
                {timeFormatter.format(currentTime)}
              </p>
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${isLight ? "dark" : "light"} theme`}
            title="Toggle theme"
            className={iconButton}
          >
            {isLight ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          <Link
            to="/team-leader/notifications"
            aria-label="View notifications"
            title="Notifications"
            className={`relative ${iconButton}`}
          >
            <Bell size={18} />
          </Link>

          {/* Profile */}
          <div className="relative ml-1 border-l border-[var(--tf-border)] pl-3 sm:pl-4">
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className="group flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-[var(--tf-surface-secondary)] sm:gap-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-sm font-bold text-[var(--tf-primary)] ring-2 ring-[var(--tf-primary)]/10">
                {getInitials(userName)}
              </div>

              <div className="hidden text-left sm:block">
                <p className="max-w-[120px] truncate text-xs font-semibold text-[var(--tf-text)]">
                  {userName}
                </p>

                <p className="mt-0.5 text-[10px] text-[var(--tf-muted)]">
                  {userRole}
                </p>
              </div>

              <ChevronDown
                size={15}
                className={`hidden text-[var(--tf-muted)] transition-transform sm:block ${
                  profileOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {profileOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close profile menu"
                  onClick={() => setProfileOpen(false)}
                  className="fixed inset-0 z-40 cursor-default"
                />

                <div
                  role="menu"
                  className="tf-anim-dropdown absolute right-0 top-full z-50 mt-3 w-[300px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-xl shadow-black/10"
                >
                  <div className="border-b border-[var(--tf-border)] p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-base font-bold text-[var(--tf-primary)]">
                        {getInitials(userName)}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                          {userName}
                        </p>

                        <p className="truncate text-xs text-[var(--tf-muted)]">
                          {userEmail}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <span className="rounded-lg bg-[var(--tf-primary)]/10 px-2.5 py-1 text-[10px] font-semibold text-[var(--tf-primary)]">
                        {userRole}
                      </span>

                      {user?.is_active !== false && (
                        <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-500">
                          Active
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="border-b border-[var(--tf-border)] py-2">
                    <InfoRow icon={Mail} label="Email" value={userEmail} />
                    <InfoRow icon={Phone} label="Phone" value={phone} />
                    <InfoRow
                      icon={Building2}
                      label="Department"
                      value={department}
                    />
                    <InfoRow
                      icon={BriefcaseBusiness}
                      label="Designation"
                      value={designation}
                    />
                    <InfoRow
                      icon={IdCard}
                      label="Employee ID"
                      value={employeeId}
                    />
                    <InfoRow icon={UserRound} label="Role" value={userRole} />
                  </div>

                  <div className="p-2">
                    <Link
                      to="/team-leader/profile"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-[var(--tf-text)] transition hover:bg-[var(--tf-surface-secondary)]"
                    >
                      <UserRound
                        size={16}
                        className="text-[var(--tf-muted)]"
                      />
                      My Profile
                    </Link>

                    <Link
                      to="/team-leader/settings"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-[var(--tf-text)] transition hover:bg-[var(--tf-surface-secondary)]"
                    >
                      <Settings
                        size={16}
                        className="text-[var(--tf-muted)]"
                      />
                      Settings
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/10"
                    >
                      <LogOut size={16} />
                      Sign out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
