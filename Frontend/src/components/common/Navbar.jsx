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

import { useThemeStore } from "../../stores/themeStore";
import { useAuthStore } from "../../stores/authStore";

const pageTitles = {
  "/dashboard": "Dashboard",
  "/departments": "Departments",
  "/designations": "Designations",
  "/skills": "Skills",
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

// Fields can be a string or a populated object ({ name } / { title })
const readValue = (value) => {
  if (!value) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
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

function InfoRow({ icon: Icon, label, value, index = 0 }) {
  if (!value) return null;
  return (
    <div
      className="tf-anim-left tf-stagger flex items-start gap-3 px-4 py-2 transition-colors duration-200 hover:bg-[var(--tf-surface-secondary)]"
      style={{ "--i": index }}
    >
      <Icon size={15} className="mt-0.5 shrink-0 text-[var(--tf-muted)]" />
      <div className="min-w-0">
        <p className="text-[10px] font-medium text-[var(--tf-muted)]">{label}</p>
        <p className="truncate text-xs font-semibold text-[var(--tf-text)]">{value}</p>
      </div>
    </div>
  );
}

export default function Navbar({ onMenuClick }) {
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const location = useLocation();
  const navigate = useNavigate();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [profileOpen, setProfileOpen] = useState(false);

  // Tick every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    setProfileOpen(false);
  }, [location.pathname]);

  // Close dropdown with Escape
  useEffect(() => {
    if (!profileOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setProfileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [profileOpen]);

  const currentDate = dateFormatter.format(currentTime);
  const formattedTime = timeFormatter.format(currentTime);

  const pageTitle = pageTitles[location.pathname] || "Workspace";

  const userName = user?.name || "User";
  const userEmail = user?.email || "";
  const userRole = formatRole(user?.role || "member");

  const department = readValue(user?.department);
  const designation = readValue(user?.designation);
  const phone = user?.phone || user?.mobile || "";
  const employeeId = user?.employeeId || user?.employee_id || "";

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
            className="rounded-xl p-2.5 text-[var(--tf-muted)] transition-all duration-200 hover:bg-[var(--tf-surface-secondary)] active:scale-90 lg:hidden"
          >
            <Menu size={21} />
          </button>

          {/* key => title re-animates whenever the page changes */}
          <div key={pageTitle} className="tf-anim-up min-w-0">
            <h2 className="truncate text-lg font-bold tracking-tight text-[var(--tf-text)] sm:text-xl">
              {pageTitle}
            </h2>
            <p className="mt-0.5 hidden text-xs text-[var(--tf-muted)] sm:block">
              Manage your workspace and stay productive.
            </p>
          </div>
        </div>

        {/* Center – date & live time */}
        <div className="hidden items-center gap-5 xl:flex">
          <div className="tf-anim-up tf-stagger flex items-center gap-2.5" style={{ "--i": 2 }}>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)] transition-transform duration-300 hover:scale-110 hover:-rotate-6">
              <CalendarDays size={17} />
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-[var(--tf-muted)]">
                Today
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[var(--tf-text)]">{currentDate}</p>
            </div>
          </div>

          <div className="h-8 w-px bg-[var(--tf-border)]" />

          <div className="tf-anim-up tf-stagger flex items-center gap-2.5" style={{ "--i": 4 }}>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 transition-transform duration-300 hover:scale-110 hover:rotate-6">
              <Clock size={17} />
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-[var(--tf-muted)]">
                Local Time · IST
              </p>
              <p className="mt-0.5 min-w-[84px] text-xs font-semibold tabular-nums text-[var(--tf-text)]">
                {formattedTime}
              </p>
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {/* Theme toggle – Sun/Moon cross-fade + rotate */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${isLight ? "dark" : "light"} theme`}
            title="Toggle theme"
            className={`tf-anim-pop ${iconButton}`}
          >
            <span className="relative block h-[18px] w-[18px]">
              <Moon
                size={18}
                className={`absolute inset-0 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  isLight ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
                }`}
              />
              <Sun
                size={18}
                className={`absolute inset-0 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  isLight ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
                }`}
              />
            </span>
          </button>

          {/* Notifications – bell rings on hover, dot pings */}
          <Link
            to="/notifications"
            aria-label="View notifications"
            title="Notifications"
            className={`tf-bell-trigger tf-anim-pop tf-stagger relative ${iconButton}`}
            style={{ "--i": 1 }}
          >
            <Bell size={18} className="tf-bell-icon" />
            <span className="absolute right-[9px] top-[8px] flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full border-2 border-[var(--tf-surface)] bg-rose-500" />
            </span>
          </Link>

          {/* Profile */}
          <div className="relative ml-1 border-l border-[var(--tf-border)] pl-3 sm:pl-4">
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className="group flex items-center gap-2 rounded-xl p-1.5 transition-all duration-200 hover:bg-[var(--tf-surface-secondary)] active:scale-[0.97] sm:gap-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-sm font-bold text-[var(--tf-primary)] ring-2 ring-[var(--tf-primary)]/10 transition-all duration-300 group-hover:scale-105 group-hover:ring-[var(--tf-primary)]/30">
                {getInitials(userName)}
              </div>

              <div className="hidden text-left sm:block">
                <p className="max-w-[120px] truncate text-xs font-semibold text-[var(--tf-text)]">
                  {userName}
                </p>
                <p className="mt-0.5 text-[10px] text-[var(--tf-muted)]">{userRole}</p>
              </div>

              <ChevronDown
                size={15}
                className={`hidden text-[var(--tf-muted)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:block ${
                  profileOpen ? "rotate-180" : "rotate-0"
                }`}
              />
            </button>

            {profileOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close profile menu"
                  onClick={() => setProfileOpen(false)}
                  className="tf-anim-fade fixed inset-0 z-40 cursor-default"
                />

                <div
                  role="menu"
                  className="tf-anim-dropdown absolute right-0 top-full z-50 mt-3 w-[300px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-xl shadow-black/10"
                >
                  {/* Identity */}
                  <div className="border-b border-[var(--tf-border)] p-4">
                    <div className="flex items-center gap-3">
                      <div className="tf-anim-pop flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-base font-bold text-[var(--tf-primary)] ring-2 ring-[var(--tf-primary)]/10">
                        {getInitials(userName)}
                      </div>

                      <div className="tf-anim-left min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                          {userName}
                        </p>
                        <p className="truncate text-xs text-[var(--tf-muted)]">{userEmail}</p>
                      </div>
                    </div>

                    <div className="tf-anim-up tf-stagger mt-3 flex items-center gap-2" style={{ "--i": 2 }}>
                      <span className="inline-flex rounded-lg bg-[var(--tf-primary)]/10 px-2.5 py-1 text-[10px] font-semibold text-[var(--tf-primary)]">
                        {userRole}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-500">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        </span>
                        Active
                      </span>
                    </div>
                  </div>

                  {/* Profile information (staggered) */}
                  <div className="border-b border-[var(--tf-border)] py-2">
                    <InfoRow icon={Mail} label="Email" value={userEmail} index={3} />
                    <InfoRow icon={Phone} label="Phone" value={phone} index={4} />
                    <InfoRow icon={Building2} label="Department" value={department} index={5} />
                    <InfoRow icon={BriefcaseBusiness} label="Designation" value={designation} index={6} />
                    <InfoRow icon={IdCard} label="Employee ID" value={employeeId} index={7} />
                    <InfoRow icon={UserRound} label="Role" value={userRole} index={8} />
                  </div>

                  {/* Actions */}
                  <div className="p-2">
                    <Link
                      to="/settings"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-[var(--tf-text)] transition-all duration-200 hover:bg-[var(--tf-surface-secondary)] active:scale-[0.98]"
                    >
                      <Settings
                        size={16}
                        className="text-[var(--tf-muted)] transition-transform duration-500 group-hover:rotate-90"
                      />
                      Profile &amp; settings
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-rose-500 transition-all duration-200 hover:bg-rose-500/10 active:scale-[0.98]"
                    >
                      <LogOut
                        size={16}
                        className="transition-transform duration-200 group-hover:translate-x-1"
                      />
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