import { useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  BriefcaseBusiness,
  Code2,
  Users,
  UsersRound,
  FolderKanban,
  ListChecks,
  CalendarRange,
  ChartNoAxesCombined,
  FileChartColumn,
  Bell,
  Settings,
  X,
  Workflow,
  FileCheck2,
  Search,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import { useAuthStore } from "../../stores/authStore";

const ALL_ROLES = ["admin", "team_manager", "team_leader", "member"];

/*
  Item shape:
  { label, path, icon, roles, badge?: "notifications", children?: [{ label, path }] }
  Items with `children` become expandable parents.
*/
const navigationGroups = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        path: "/dashboard",
        icon: LayoutDashboard,
        roles: ALL_ROLES,
      },
    ],
  },
  {
    title: "Organization",
    items: [
      {
        label: "Departments",
        path: "/departments",
        icon: Building2,
        roles: ["admin"],
      },
      {
        label: "Designations",
        path: "/designations",
        icon: BriefcaseBusiness,
        roles: ["admin"],
      },
      { label: "Skills", path: "/skills", icon: Code2, roles: ["admin"] },
      { label: "Users", path: "/users", icon: Users, roles: ["admin"] },
      { label: "Teams", path: "/teams", icon: UsersRound, roles: ALL_ROLES },
    ],
  },
  {
    title: "Work Management",
    items: [
      {
        label: "Projects",
        path: "/projects",
        icon: FolderKanban,
        roles: ALL_ROLES,
      },
      { label: "Tasks", path: "/tasks", icon: ListChecks, roles: ALL_ROLES },
      {
        label: "Submissions",
        path: "/submissions",
        icon: FileCheck2,
        roles: ["admin"],
      },
      {
        label: "Resource Allocation",
        path: "/allocations",
        icon: CalendarRange,
        roles: ALL_ROLES,
      },
    ],
  },
  {
    title: "Insights",
    items: [
      {
        label: "Analytics",
        path: "/analytics",
        icon: ChartNoAxesCombined,
        roles: ALL_ROLES,
      },
      {
        label: "Reports",
        path: "/reports",
        icon: FileChartColumn,
        roles: ALL_ROLES,
      },
    ],
  },
  {
    title: "Communication",
    items: [
      {
        label: "Notifications",
        path: "/notifications",
        icon: Bell,
        roles: ALL_ROLES,
        badge: "notifications",
      },
    ],
  },
];

const formatRole = (role = "") =>
  role
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("") || "U";

/* Soft tint of the primary colour (works in light + dark via CSS vars) */
const SOFT = "bg-[color-mix(in_srgb,var(--tf-primary)_12%,transparent)]";

/* Smooth height collapse without measuring: grid rows 0fr -> 1fr */
const collapseWrap = (open) =>
  `grid transition-[grid-template-rows,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
    open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
  }`;

function Badge({ count }) {
  if (!count) return null;
  return (
    <span className="tf-anim-pop flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--tf-primary)] px-1 text-[10px] font-bold leading-none text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function Sidebar({
  mobileOpen,
  onClose,
  collapsed = false, // desktop icon-only rail
  onToggleCollapse, // () => void
  notificationCount = 0,
}) {
  const user = useAuthStore((state) => state.user);
  const { pathname } = useLocation();

  const userRole = user?.role;
  const userName = user?.name || "User";

  const [query, setQuery] = useState("");
  const [closedGroups, setClosedGroups] = useState({});
  const [openParents, setOpenParents] = useState({});

  const rail = collapsed;

  const visibleGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return navigationGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            item.roles.includes(userRole) &&
            (!q || item.label.toLowerCase().includes(q)),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [userRole, query]);

  const toggleGroup = (title) =>
    setClosedGroups((s) => ({ ...s, [title]: !s[title] }));

  const toggleParent = (path) =>
    setOpenParents((s) => ({ ...s, [path]: !s[path] }));

  const linkClass = ({ isActive }) =>
    `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-200 active:scale-[0.98] ${
      rail ? "lg:justify-center lg:px-0" : ""
    } ${
      isActive
        ? `${SOFT} text-[var(--tf-primary)]`
        : "text-[var(--tf-muted)] hover:translate-x-0.5 hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
    }`;

  const renderItem = (item, index) => {
    const { label, path, icon: Icon, children, badge } = item;
    const count = badge === "notifications" ? notificationCount : 0;
    const stagger = { "--i": index };

    /* ---------- Expandable parent ---------- */
    if (children?.length) {
      const childActive = children.some(
        (c) => pathname === c.path || pathname.startsWith(`${c.path}/`),
      );
      const open = openParents[path] ?? childActive;

      return (
        <div key={path} className="tf-anim-left tf-stagger" style={stagger}>
          <button
            type="button"
            onClick={() => toggleParent(path)}
            title={rail ? label : undefined}
            aria-expanded={open}
            className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-300 active:scale-[0.98] ${
              rail ? "lg:justify-center lg:px-0" : ""
            } ${
              open || childActive
                ? "bg-[var(--tf-primary)] text-white"
                : "text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
            } ${open ? "rounded-b-none" : ""}`}
          >
            <Icon
              size={18}
              strokeWidth={1.8}
              className="shrink-0 transition-transform duration-200 group-hover:scale-110"
            />
            <span className={`flex-1 text-left ${rail ? "lg:hidden" : ""}`}>
              {label}
            </span>
            <span
              className={`inline-block text-base leading-none transition-transform duration-300 ${
                open ? "rotate-180" : "rotate-0"
              } ${rail ? "lg:hidden" : ""}`}
            >
              {open ? "−" : "+"}
            </span>
          </button>

          {!rail && (
            <div className={collapseWrap(open)}>
              <div className="min-h-0 overflow-hidden">
                <div className={`space-y-0.5 rounded-b-lg ${SOFT} px-3 py-2`}>
                  {children.map((c) => (
                    <NavLink
                      key={c.path}
                      to={c.path}
                      end
                      onClick={onClose}
                      className={({ isActive }) =>
                        `block rounded-md px-3 py-2 text-[12.5px] transition-all duration-200 hover:translate-x-1 ${
                          isActive
                            ? "font-semibold text-[var(--tf-primary)]"
                            : "text-[var(--tf-muted)] hover:text-[var(--tf-text)]"
                        }`
                      }
                    >
                      {c.label}
                    </NavLink>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      );
    }

    /* ---------- Normal link ---------- */
    return (
      <div key={path} className="tf-anim-left tf-stagger" style={stagger}>
        <NavLink
          to={path}
          end
          onClick={onClose}
          title={rail ? label : undefined}
          className={linkClass}
        >
          {({ isActive }) => (
            <>
              {/* Active indicator bar grows in/out */}
              <span
                aria-hidden="true"
                className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 origin-center rounded-r-full bg-[var(--tf-primary)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  isActive ? "scale-y-100" : "scale-y-0"
                }`}
              />

              <span className="relative shrink-0">
                <Icon
                  size={18}
                  strokeWidth={1.8}
                  className="transition-transform duration-200 group-hover:scale-110"
                />
                {count > 0 && rail && (
                  <span className="absolute -right-1 -top-1 hidden h-2 w-2 rounded-full bg-[var(--tf-primary)] ring-2 ring-[var(--tf-surface)] lg:block" />
                )}
              </span>

              <span className={`flex-1 ${rail ? "lg:hidden" : ""}`}>
                {label}
              </span>

              <span className={rail ? "lg:hidden" : ""}>
                <Badge count={count} />
              </span>
            </>
          )}
        </NavLink>
      </div>
    );
  };

  // Running index so nav items cascade in one after another.
  let itemIndex = 0;

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={onClose}
          className="tf-anim-fade fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-[var(--tf-border)] bg-[var(--tf-surface)] transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:translate-x-0 ${
          rail ? "lg:w-[72px]" : "lg:w-[264px]"
        } ${mobileOpen ? "translate-x-0 shadow-xl shadow-slate-950/10" : "-translate-x-full"}`}
      >
        {/* Brand */}
        <div
          className={`flex h-[68px] shrink-0 items-center justify-between px-5 ${
            rail ? "lg:justify-center lg:px-0" : ""
          }`}
        >
          <div className="group flex items-center gap-3">
            <div className="tf-anim-pop flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--tf-primary)] text-white shadow-sm transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105">
              <Workflow size={19} strokeWidth={2.2} />
            </div>
            <h1
              className={`tf-anim-left text-[16px] font-bold tracking-tight text-[var(--tf-text)] ${
                rail ? "lg:hidden" : ""
              }`}
            >
              TeamFlow
            </h1>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-[var(--tf-muted)] transition duration-200 hover:rotate-90 hover:bg-[var(--tf-surface-secondary)] lg:hidden"
          >
            <X size={19} />
          </button>

          {onToggleCollapse && !rail && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="hidden rounded-lg p-2 text-[var(--tf-muted)] transition duration-200 hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)] active:scale-90 lg:block"
            >
              <PanelLeftClose size={18} />
            </button>
          )}
        </div>

        {/* Quick search */}
        <div
          className={`px-4 pb-3 ${rail ? "lg:flex lg:justify-center lg:px-0" : ""}`}
        >
          {rail ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Open search"
              title="Search"
              className={`hidden h-10 w-10 items-center justify-center rounded-full ${SOFT} text-[var(--tf-primary)] transition duration-200 hover:scale-110 active:scale-95 lg:flex`}
            >
              <Search size={17} />
            </button>
          ) : null}

          <label
            className={`tf-anim-up flex items-center gap-2.5 rounded-full bg-[var(--tf-surface-secondary)] px-4 py-2.5 transition-all duration-200 focus-within:scale-[1.02] focus-within:ring-2 focus-within:ring-[var(--tf-primary)]/40 ${
              rail ? "lg:hidden" : ""
            }`}
          >
            <Search size={16} className="shrink-0 text-[var(--tf-primary)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Quick search"
              aria-label="Quick search"
              className="w-full bg-transparent text-[12.5px] text-[var(--tf-text)] outline-none placeholder:text-[var(--tf-muted)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="tf-anim-pop text-[var(--tf-muted)] transition hover:rotate-90 hover:text-[var(--tf-text)]"
              >
                <X size={14} />
              </button>
            )}
          </label>
        </div>

        {/* Navigation */}
        <div
          className={`flex-1 overflow-y-auto px-4 pb-4 ${rail ? "lg:px-3" : ""}`}
        >
          {visibleGroups.length === 0 && (
            <p className="tf-anim-fade px-3 py-6 text-center text-xs text-[var(--tf-muted)]">
              No matches for “{query}”
            </p>
          )}

          {visibleGroups.map((group, index) => {
            const isClosed = Boolean(closedGroups[group.title]) && !query;
            const singleGroup =
              group.items.length === 1 && group.title === "Overview";

            return (
              <section
                key={group.title}
                className={
                  index > 0
                    ? "mt-2 border-t border-[var(--tf-border)] pt-3"
                    : ""
                }
              >
                {/* Group header with rotating chevron (hidden in rail mode) */}
                {!singleGroup && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.title)}
                    aria-expanded={!isClosed}
                    className={`mb-1 flex w-full items-center justify-between rounded-md px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--tf-muted)] transition-colors duration-200 hover:text-[var(--tf-text)] ${
                      rail ? "lg:hidden" : ""
                    }`}
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      size={13}
                      className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isClosed ? "-rotate-90" : "rotate-0"
                      }`}
                    />
                  </button>
                )}

                {/* Smoothly collapsing list */}
                <div className={collapseWrap(!isClosed)}>
                  <nav className="min-h-0 space-y-0.5 overflow-hidden">
                    {group.items.map((item) => renderItem(item, itemIndex++))}
                  </nav>
                </div>
              </section>
            );
          })}
        </div>

        {/* Settings */}
        <div className="shrink-0 border-t border-[var(--tf-border)] px-4 py-2">
          <NavLink
            to="/settings"
            onClick={onClose}
            title={rail ? "Settings" : undefined}
            className={linkClass}
          >
            <Settings
              size={18}
              strokeWidth={1.8}
              className="shrink-0 transition-transform duration-500 group-hover:rotate-90"
            />
            <span className={`flex-1 ${rail ? "lg:hidden" : ""}`}>
              Settings
            </span>
          </NavLink>

          {onToggleCollapse && rail && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand"
              className="mt-1 hidden w-full items-center justify-center rounded-lg py-2.5 text-[var(--tf-muted)] transition duration-200 hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)] active:scale-95 lg:flex"
            >
              <PanelLeftOpen size={18} />
            </button>
          )}
        </div>

        {/* User */}
        <div
          className={`tf-anim-up flex shrink-0 items-center gap-3 border-t border-[var(--tf-border)] px-5 py-4 ${
            rail ? "lg:justify-center lg:px-0" : ""
          }`}
        >
          <div className="relative shrink-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[var(--tf-surface-secondary)] text-[13px] font-semibold text-[var(--tf-text)] transition-transform duration-200 hover:scale-105">
              {getInitials(userName)}
            </div>
            {/* Online dot with soft ping */}
            <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--tf-surface)]" />
            </span>
          </div>

          <div className={`min-w-0 flex-1 ${rail ? "lg:hidden" : ""}`}>
            <p className="truncate text-[13px] font-semibold text-[var(--tf-text)]">
              {userName}
            </p>
            <p className="truncate text-[10px] font-medium uppercase tracking-wider text-[var(--tf-muted)]">
              {formatRole(userRole)}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
