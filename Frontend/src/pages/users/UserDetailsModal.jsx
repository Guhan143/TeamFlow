import {
  X,
  Mail,
  Phone,
  Calendar,
  ShieldCheck,
  BriefcaseBusiness,
  Users,
  FolderKanban,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  ListTodo,
  Target,
  Activity,
  Code2,
  UserRound,
} from "lucide-react";

import Badge from "../../components/ui/Badge";

// =========================================
// HELPERS
// =========================================

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatStatus = (status) => {
  if (!status) return "Unknown";

  return String(status)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const isObjectId = (value) =>
  typeof value === "string" && /^[a-f\d]{24}$/i.test(value);

const getInitials = (name = "") => {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return "U";

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
};

// =========================================
// STAT CARD
// =========================================

const StatCard = ({ label, value = 0, icon: Icon }) => (
  <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4">
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs text-[var(--tf-muted)]">{label}</p>

      <Icon size={18} className="shrink-0 text-[var(--tf-primary)]" />
    </div>

    <p className="mt-3 text-2xl font-bold text-[var(--tf-text)]">
      {value ?? 0}
    </p>
  </div>
);

// =========================================
// SECTION TITLE
// =========================================

const SectionTitle = ({ icon: Icon, title, count }) => (
  <div className="mb-4 flex items-center justify-between gap-3">
    <div className="flex items-center gap-2">
      <Icon size={18} className="text-[var(--tf-primary)]" />

      <h3 className="font-semibold text-[var(--tf-text)]">{title}</h3>
    </div>

    {count !== undefined && (
      <span className="text-xs text-[var(--tf-muted)]">{count}</span>
    )}
  </div>
);

// =========================================
// EMPTY STATE
// =========================================

const EmptyState = ({ message }) => (
  <div className="rounded-xl border border-[var(--tf-border)] p-5 text-center text-sm text-[var(--tf-muted)]">
    {message}
  </div>
);

// =========================================
// PROGRESS BAR
// =========================================

const ProgressBar = ({ value = 0 }) => {
  const progress = Math.min(100, Math.max(0, Number(value) || 0));

  return (
    <div className="h-2 overflow-hidden rounded-full bg-[var(--tf-surface-secondary)]">
      <div
        className="h-full rounded-full bg-[var(--tf-primary)] transition-all"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
};

// =========================================
// PROJECT CARD
// =========================================

const ProjectCard = ({ project }) => {
  const progress = Math.min(100, Math.max(0, Number(project.progress) || 0));

  return (
    <div className="rounded-xl border border-[var(--tf-border)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="font-semibold text-[var(--tf-text)]">
            {project.name || "Untitled Project"}
          </h4>

          <p className="mt-1 text-xs text-[var(--tf-muted)]">
            Due date: {formatDate(project.due_date)}
          </p>
        </div>

        <Badge variant={project.status === "completed" ? "success" : "neutral"}>
          {formatStatus(project.status)}
        </Badge>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex justify-between text-xs">
          <span className="text-[var(--tf-muted)]">Project progress</span>

          <span className="font-semibold text-[var(--tf-text)]">
            {progress}%
          </span>
        </div>

        <ProgressBar value={progress} />

        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-[var(--tf-muted)]">
          <span>{project.completed_tasks ?? 0} completed tasks</span>

          <span>{project.total_tasks ?? 0} total tasks</span>
        </div>
      </div>
    </div>
  );
};

// =========================================
// USER DETAILS MODAL
// =========================================

export default function UserDetailsModal({ user, onClose }) {
  if (!user) return null;

  // =========================================
  // USER DATA
  // =========================================

  const overview = user.overview || {};

  const team = user.team || {};

  const currentProjects = Array.isArray(user.current_projects)
    ? user.current_projects
    : [];

  const completedProjects = Array.isArray(user.completed_projects)
    ? user.completed_projects
    : [];

  const activities = Array.isArray(user.recent_activities)
    ? user.recent_activities
    : [];

  // =========================================
  // SKILL NAMES
  // =========================================

  // Supports:
  // skills: ["React", "JavaScript"]
  // skills: [{ id: "...", name: "React" }]
  // skills: [{ _id: "...", name: "React" }]

  const skillNames = (Array.isArray(user.skills) ? user.skills : [])
    .map((skill) => {
      if (typeof skill === "string") {
        return isObjectId(skill) ? null : skill;
      }

      if (skill && typeof skill === "object") {
        return skill.name || null;
      }

      return null;
    })
    .filter(Boolean);

  // =========================================
  // PERSONAL INFORMATION
  // =========================================

  const details = [
    {
      label: "Email",
      value: user.email || "Not provided",
      icon: Mail,
    },
    {
      label: "Phone",
      value: user.phone || "Not provided",
      icon: Phone,
    },
    {
      label: "Role",
      value: formatStatus(user.role),
      icon: ShieldCheck,
    },
    {
      label: "Designation",
      value:
        typeof user.designation === "string"
          ? user.designation
          : user.designation?.name || "Not assigned",
      icon: BriefcaseBusiness,
    },
    {
      label: "Joined",
      value: formatDate(user.created_at),
      icon: Calendar,
    },
  ];

  // =========================================
  // RENDER
  // =========================================

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-[var(--tf-border)] p-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--tf-text)]">
              User Profile
            </h2>

            <p className="text-xs text-[var(--tf-muted)]">
              User information and performance overview
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)]"
            aria-label="Close user details"
          >
            <X size={20} />
          </button>
        </div>

        {/* CONTENT */}

        <div className="space-y-7 overflow-y-auto p-5">
          {/* PROFILE */}

          <section className="flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--tf-primary)]/10 text-xl font-bold text-[var(--tf-primary)]">
              {getInitials(user.name)}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-xl font-bold text-[var(--tf-text)]">
                {user.name || "Unknown User"}
              </h3>

              <p className="break-all text-sm text-[var(--tf-muted)]">
                {user.email || "No email provided"}
              </p>

              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant={user.is_active ? "success" : "neutral"}>
                  {user.is_active ? "Active" : "Inactive"}
                </Badge>

                <Badge variant="info">{formatStatus(user.role)}</Badge>
              </div>
            </div>
          </section>

          {/* PERSONAL INFORMATION */}

          <section>
            <SectionTitle icon={UserRound} title="Personal Information" />

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--tf-border)] p-4 sm:grid-cols-2">
              {details.map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon
                    size={18}
                    className="mt-1 shrink-0 text-[var(--tf-muted)]"
                  />

                  <div className="min-w-0">
                    <p className="text-xs text-[var(--tf-muted)]">{label}</p>

                    <p className="mt-1 break-words text-sm capitalize text-[var(--tf-text)]">
                      {value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* TEAM INFORMATION */}

          <section>
            <SectionTitle icon={Users} title="Team Information" />

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--tf-border)] p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[var(--tf-muted)]">Team</p>

                <p className="mt-1 font-semibold text-[var(--tf-text)]">
                  {team.name || "Not assigned"}
                </p>
              </div>

              <div>
                <p className="text-xs text-[var(--tf-muted)]">Team Leader</p>

                <p className="mt-1 font-semibold text-[var(--tf-text)]">
                  {team.team_leader || "Not assigned"}
                </p>
              </div>

              <div>
                <p className="text-xs text-[var(--tf-muted)]">Team Manager</p>

                <p className="mt-1 font-semibold text-[var(--tf-text)]">
                  {team.team_manager || "Not assigned"}
                </p>
              </div>
            </div>
          </section>

          {/* PERFORMANCE OVERVIEW */}

          <section>
            <SectionTitle icon={Activity} title="Performance Overview" />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard
                label="Total Projects"
                value={overview.total_projects}
                icon={FolderKanban}
              />

              <StatCard
                label="Completed Projects"
                value={overview.completed_projects}
                icon={CheckCircle2}
              />

              <StatCard
                label="Ongoing Projects"
                value={overview.ongoing_projects}
                icon={Clock3}
              />

              <StatCard
                label="Overdue Projects"
                value={overview.overdue_projects}
                icon={AlertTriangle}
              />

              <StatCard
                label="Total Tasks"
                value={overview.total_tasks}
                icon={ListTodo}
              />

              <StatCard
                label="Completed Tasks"
                value={overview.completed_tasks}
                icon={CheckCircle2}
              />

              <StatCard
                label="Pending Tasks"
                value={overview.pending_tasks}
                icon={Clock3}
              />

              <StatCard
                label="Overdue Tasks"
                value={overview.overdue_tasks}
                icon={AlertTriangle}
              />
            </div>
          </section>

          {/* CURRENT PROJECTS */}

          <section>
            <SectionTitle
              icon={Target}
              title="Current Projects"
              count={`${currentProjects.length} projects`}
            />

            <div className="space-y-3">
              {currentProjects.length > 0 ? (
                currentProjects.map((project, index) => (
                  <ProjectCard key={project.id || index} project={project} />
                ))
              ) : (
                <EmptyState message="No current projects assigned." />
              )}
            </div>
          </section>

          {/* COMPLETED PROJECTS */}

          <section>
            <SectionTitle
              icon={CheckCircle2}
              title="Completed Projects"
              count={`${completedProjects.length} projects`}
            />

            <div className="space-y-2">
              {completedProjects.length > 0 ? (
                completedProjects.map((project, index) => (
                  <div
                    key={project.id || index}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--tf-border)] p-4"
                  >
                    <div>
                      <p className="font-medium text-[var(--tf-text)]">
                        {project.name || "Untitled Project"}
                      </p>

                      <p className="mt-1 text-xs text-[var(--tf-muted)]">
                        Due date: {formatDate(project.due_date)}
                      </p>
                    </div>

                    <Badge variant="success">Completed</Badge>
                  </div>
                ))
              ) : (
                <EmptyState message="No completed projects yet." />
              )}
            </div>
          </section>

          {/* ASSIGNED SKILLS */}

          <section>
            <SectionTitle
              icon={Code2}
              title="Assigned Skills"
              count={`${skillNames.length} skills`}
            />

            <div className="flex flex-wrap gap-2">
              {skillNames.length > 0 ? (
                skillNames.map((name, index) => (
                  <span
                    key={`${name}-${index}`}
                    className="rounded-lg bg-[var(--tf-surface-secondary)] px-3 py-2 text-xs font-medium text-[var(--tf-text)]"
                  >
                    {name}
                  </span>
                ))
              ) : (
                <p className="text-sm text-[var(--tf-muted)]">
                  No assigned skills available.
                </p>
              )}
            </div>
          </section>

          {/* RECENT ACTIVITIES */}

          <section>
            <SectionTitle
              icon={Activity}
              title="Recent Activities"
              count={`${activities.length} activities`}
            />

            <div className="space-y-4">
              {activities.length > 0 ? (
                activities.map((activity, index) => (
                  <div
                    key={activity.id || index}
                    className="flex gap-3 border-l-2 border-[var(--tf-primary)] pl-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-[var(--tf-text)]">
                        {activity.message ||
                          activity.description ||
                          formatStatus(activity.action)}
                      </p>

                      <p className="mt-1 text-xs text-[var(--tf-muted)]">
                        {formatDate(activity.created_at)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState message="No recent activities." />
              )}
            </div>
          </section>
        </div>

        {/* FOOTER */}

        <div className="flex justify-end border-t border-[var(--tf-border)] p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--tf-primary)] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
