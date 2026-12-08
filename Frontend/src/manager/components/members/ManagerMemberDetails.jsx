
import {
  X,
  Mail,
  Phone,
  BriefcaseBusiness,
  Users,
  CalendarDays,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  ListTodo,
  Activity,
  FolderKanban,
  UserRound,
  ArrowUpRight,
} from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import ProgressBar from "../../../components/ui/ProgressBar";

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatStatus = (status = "todo") =>
  status.replaceAll("_", " ");

const statusVariant = (status) => {
  switch (status) {
    case "completed":
      return "success";
    case "in_progress":
      return "info";
    case "review":
      return "warning";
    case "changes_requested":
    case "cancelled":
      return "danger";
    default:
      return "neutral";
  }
};

function SectionHeader({ title, icon: Icon, count }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[var(--tf-border)] pb-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon size={17} />
        </div>

        <h3 className="text-sm font-semibold text-[var(--tf-text)]">
          {title}
        </h3>
      </div>

      {count !== undefined && (
        <span className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--tf-muted)]">
          {count}
        </span>
      )}
    </div>
  );
}

function DetailSection({ title, icon, count, children }) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} icon={icon} count={count} />
      {children}
    </section>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--tf-border)] bg-[var(--tf-surface-secondary)]/40 px-4 py-7 text-center">
      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]">
        <Activity size={18} />
      </div>

      <p className="text-sm text-[var(--tf-muted)]">{message}</p>
    </div>
  );
}

function InfoCard({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-3 transition-colors hover:bg-[var(--tf-surface-secondary)]">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]">
        <Icon size={16} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-[var(--tf-muted)]">{label}</p>
        <p className="mt-1 break-all text-sm font-medium text-[var(--tf-text)]">
          {value || "Not available"}
        </p>
      </div>
    </div>
  );
}

function PerformanceCard({ label, value, icon: Icon, tone = "primary" }) {
  const tones = {
    primary: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-500",
    warning: "bg-amber-500/10 text-amber-500",
    danger: "bg-red-500/10 text-red-500",
  };

  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-4 transition-all hover:-translate-y-0.5 hover:shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[var(--tf-muted)]">
          {label}
        </p>

        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${tones[tone]}`}>
          <Icon size={16} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold tabular-nums text-[var(--tf-text)]">
        {value ?? 0}
      </p>
    </div>
  );
}

function ActivityRow({ activity }) {
  return (
    <div className="flex gap-3">
      <div className="relative flex w-8 shrink-0 justify-center">
        <div className="z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] text-primary">
          <Activity size={14} />
        </div>
      </div>

      <div className="min-w-0 flex-1 border-b border-[var(--tf-border)] pb-4 last:border-0">
        <p className="break-words text-sm font-medium leading-6 text-[var(--tf-text)]">
          {activity.message || activity.action || "Activity recorded"}
        </p>

        <p className="mt-1 text-xs text-[var(--tf-muted)]">
          {formatDate(activity.created_at)}
        </p>
      </div>
    </div>
  );
}

export default function ManagerMemberDetails({
  member,
  loading = false,
  onClose,
}) {
  if (!member && !loading) return null;

  const overview = member?.overview || {};
  const tasks = member?.tasks || [];
  const projects = member?.projects || [];
  const activities = member?.recent_activities || [];
  const skills = member?.skill_details || [];
  const teams = member?.teams || [];

  const totalTasks = overview.total_tasks || 0;
  const completedTasks = overview.completed_tasks || 0;

  const completion = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close member details"
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <aside className="tf-card relative flex h-full w-full max-w-3xl flex-col overflow-hidden border-l border-[var(--tf-border)] shadow-2xl">
        {/* Header */}
        <header className="z-10 flex shrink-0 items-center justify-between border-b border-[var(--tf-border)] bg-[var(--tf-card)] px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <UserRound size={17} />
              </div>

              <h2 className="text-base font-bold text-[var(--tf-text)]">
                Member Details
              </h2>
            </div>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              Profile, team information and work performance
            </p>
          </div>

          <Button variant="ghost" size="sm" onClick={onClose}>
            <X size={18} />
          </Button>
        </header>

        {loading ? (
          <div className="flex flex-1 items-center justify-center bg-[var(--tf-bg)]">
            <div className="text-center">
              <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
              <p className="text-sm text-[var(--tf-muted)]">
                Loading member details...
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 space-y-7 overflow-y-auto bg-[var(--tf-bg)] p-5">

            {/* Profile */}
            <section className="overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-card)]">
              <div className="h-24 bg-gradient-to-r from-primary/20 via-primary/10 to-transparent" />

              <div className="px-5 pb-5">
                <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
                  <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-[var(--tf-card)] bg-primary/10 text-2xl font-bold text-primary shadow-sm">
                    {member.avatar_url ? (
                      <img
                        src={member.avatar_url}
                        alt={member.name || "Member"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      member.name?.charAt(0)?.toUpperCase() || "M"
                    )}
                  </div>

                  <Badge variant={member.is_active ? "success" : "danger"}>
                    {member.is_active ? "Active Member" : "Inactive Member"}
                  </Badge>
                </div>

                <div className="mt-3">
                  <h3 className="text-xl font-bold text-[var(--tf-text)]">
                    {member.name || "Unnamed Member"}
                  </h3>

                  <p className="mt-1 text-sm text-[var(--tf-muted)]">
                    {member.designation || "Designation not assigned"}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--tf-muted)]">
                      <BriefcaseBusiness size={13} />
                      Team Member
                    </span>

                    {member.email && (
                      <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] px-3 py-1.5 text-xs text-[var(--tf-muted)]">
                        <Mail size={13} />
                        <span className="truncate">{member.email}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Performance overview */}
            <DetailSection title="Performance Overview" icon={Activity}>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <PerformanceCard
                  label="Total Tasks"
                  value={totalTasks}
                  icon={ListTodo}
                />

                <PerformanceCard
                  label="Completed"
                  value={completedTasks}
                  icon={CheckCircle2}
                  tone="success"
                />

                <PerformanceCard
                  label="Pending"
                  value={overview.pending_tasks}
                  icon={Clock3}
                  tone="warning"
                />

                <PerformanceCard
                  label="Overdue"
                  value={overview.overdue_tasks}
                  icon={AlertTriangle}
                  tone="danger"
                />
              </div>

              <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--tf-text)]">
                      Task completion rate
                    </p>

                    <p className="mt-1 text-xs text-[var(--tf-muted)]">
                      Completed tasks compared to assigned tasks
                    </p>
                  </div>

                  <span className="text-xl font-bold tabular-nums text-primary">
                    {completion}%
                  </span>
                </div>

                <ProgressBar value={completion} showLabel={false} />
              </div>
            </DetailSection>

            {/* Contact */}
            <DetailSection title="Contact Information" icon={Mail}>
              <div className="grid gap-3 sm:grid-cols-2">
                <InfoCard
                  icon={Mail}
                  label="Email Address"
                  value={member.email}
                />

                <InfoCard
                  icon={Phone}
                  label="Phone Number"
                  value={member.phone}
                />

                <InfoCard
                  icon={CalendarDays}
                  label="Joined Date"
                  value={formatDate(member.created_at)}
                />

                <InfoCard
                  icon={Clock3}
                  label="Last Login"
                  value={formatDate(member.last_login)}
                />
              </div>
            </DetailSection>

            {/* Skills */}
            <DetailSection
              title="Professional Skills"
              icon={BriefcaseBusiness}
              count={skills.length}
            >
              {skills.length ? (
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, index) => (
                    <div
                      key={skill.id || skill.name || index}
                      className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] px-3 py-2.5 transition-colors hover:border-primary/30"
                    >
                      <p className="text-sm font-semibold text-[var(--tf-text)]">
                        {skill.name}
                      </p>

                      {skill.category && (
                        <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
                          {skill.category}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="No professional skills assigned." />
              )}
            </DetailSection>

            {/* Teams */}
            <DetailSection
              title="Team Information"
              icon={Users}
              count={teams.length}
            >
              {teams.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {teams.map((team, index) => (
                    <div
                      key={team.id || index}
                      className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-4 transition-all hover:border-primary/30 hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--tf-text)]">
                            {team.name || "Unnamed Team"}
                          </p>

                          <p className="mt-1 text-xs text-[var(--tf-muted)]">
                            Assigned team
                          </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Users size={17} />
                        </div>
                      </div>

                      <div className="mt-4 space-y-3 border-t border-[var(--tf-border)] pt-3">
                        <div>
                          <p className="text-xs text-[var(--tf-muted)]">
                            Team Leader
                          </p>

                          <p className="mt-1 text-sm font-medium text-[var(--tf-text)]">
                            {team.team_leader || "Not assigned"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-[var(--tf-muted)]">
                            Manager
                          </p>

                          <p className="mt-1 text-sm font-medium text-[var(--tf-text)]">
                            {team.team_manager || "Not available"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="No team information available." />
              )}
            </DetailSection>

            {/* Projects */}
            <DetailSection
              title="Assigned Projects"
              icon={FolderKanban}
              count={projects.length}
            >
              {projects.length ? (
                <div className="space-y-3">
                  {projects.map((project, index) => (
                    <div
                      key={project.id || index}
                      className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-4 transition-colors hover:border-primary/30"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--tf-text)]">
                            {project.name || "Untitled Project"}
                          </p>

                          <p className="mt-1 text-xs text-[var(--tf-muted)]">
                            Project assignment
                          </p>
                        </div>

                        <Badge variant="info">
                          {formatStatus(project.status || "Not available")}
                        </Badge>
                      </div>

                      <div className="my-4">
                        <ProgressBar
                          value={project.progress || 0}
                          showLabel
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--tf-border)] pt-3 text-xs text-[var(--tf-muted)]">
                        <span>
                          <span className="font-semibold text-[var(--tf-text)]">
                            {project.completed_tasks || 0}
                          </span>
                          {" "}of {project.total_tasks || 0} tasks completed
                        </span>

                        <span>
                          Deadline: {formatDate(project.deadline)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="No projects found in the managed teams." />
              )}
            </DetailSection>

            {/* Tasks */}
            <DetailSection
              title="Assigned Tasks"
              icon={ListTodo}
              count={tasks.length}
            >
              {tasks.length ? (
                <div className="space-y-3">
                  {tasks.map((task, index) => (
                    <div
                      key={task.id || index}
                      className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-4 transition-colors hover:border-primary/30"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-[var(--tf-text)]">
                            {task.title || "Untitled Task"}
                          </p>

                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--tf-muted)]">
                              {task.description}
                            </p>
                          )}
                        </div>

                        <Badge variant={statusVariant(task.status)}>
                          {formatStatus(task.status)}
                        </Badge>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--tf-border)] pt-3 sm:grid-cols-3">
                        <div>
                          <p className="text-xs text-[var(--tf-muted)]">
                            Priority
                          </p>

                          <p className="mt-1 text-sm font-semibold capitalize text-[var(--tf-text)]">
                            {task.priority || "Not set"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-[var(--tf-muted)]">
                            Due Date
                          </p>

                          <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                            {formatDate(task.due_date)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-[var(--tf-muted)]">
                            Progress
                          </p>

                          <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                            {task.progress || 0}%
                          </p>
                        </div>
                      </div>

                      {task.review_note && (
                        <div className="mt-3 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-3">
                          <p className="text-xs font-semibold text-[var(--tf-text)]">
                            Review feedback
                          </p>

                          <p className="mt-1 text-xs leading-5 text-[var(--tf-muted)]">
                            {task.review_note}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="No assigned tasks found." />
              )}
            </DetailSection>

            {/* Activities */}
            <DetailSection
              title="Recent Activities"
              icon={Activity}
              count={activities.length}
            >
              {activities.length ? (
                <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-4">
                  <div className="space-y-4">
                    {activities.map((activity, index) => (
                      <ActivityRow
                        key={activity.id || index}
                        activity={activity}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState message="No recent activities available." />
              )}
            </DetailSection>
          </div>
        )}
      </aside>
    </div>
  );
}
