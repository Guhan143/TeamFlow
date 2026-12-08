import { Activity, CalendarDays } from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import EmptyState from "../../../components/ui/EmptyState";
import SectionHeader from "../../../components/ui/SectionHeader";

const numberValue = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatDate = (value) => {
  if (!value) return "Date not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date not available";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const getStatusVariant = (status) => {
  const normalized = String(status || "").toLowerCase();

  if (["completed", "approved"].some((value) => normalized.includes(value))) {
    return "success";
  }

  if (["overdue", "cancelled"].some((value) => normalized.includes(value))) {
    return "danger";
  }

  if (
    ["review", "pending", "hold"].some((value) => normalized.includes(value))
  ) {
    return "warning";
  }

  if (["progress", "active"].some((value) => normalized.includes(value))) {
    return "info";
  }

  return "neutral";
};

export default function TeamLeaderWorkspaceSnapshot({
  stats = {},
  upcomingDeadlines = [],
}) {
  return (
    <div className="space-y-5">
      {/* Team Snapshot */}
      <Card>
        <SectionHeader
          title="Team Snapshot"
          description="Your team's current workload at a glance."
          icon={Activity}
        />

        <div className="space-y-4 py-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[var(--tf-muted)]">Team Members</span>
            <span className="font-semibold text-[var(--tf-text)]">
              {numberValue(stats.total_members)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[var(--tf-muted)]">
              Assigned Projects
            </span>
            <span className="font-semibold text-[var(--tf-text)]">
              {numberValue(stats.total_projects)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[var(--tf-muted)]">
              Pending Reviews
            </span>
            <span className="font-semibold text-amber-500">
              {numberValue(stats.review_tasks)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[var(--tf-muted)]">
              Overdue Tasks
            </span>
            <span className="font-semibold text-red-500">
              {numberValue(stats.overdue_tasks)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[var(--tf-muted)]">
              Completed Tasks
            </span>
            <span className="font-semibold text-emerald-500">
              {numberValue(stats.completed_tasks)}
            </span>
          </div>
        </div>
      </Card>

      {/* Upcoming Deadlines */}
      <Card>
        <SectionHeader
          title="Upcoming Deadlines"
          description="Your team's tasks due within the next seven days."
          icon={CalendarDays}
        />

        {upcomingDeadlines.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No upcoming deadlines"
            description="There are no upcoming task deadlines to display."
          />
        ) : (
          <div className="divide-y divide-[var(--tf-border)]">
            {upcomingDeadlines.map((task, index) => {
              const taskTitle = task?.title || "Untitled task";

              const taskId =
                task?.task_id ||
                task?.id ||
                task?._id ||
                `${taskTitle}-${index}`;

              return (
                <div
                  key={taskId}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-bg)] text-[var(--tf-primary)]">
                      <CalendarDays size={18} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                        {taskTitle}
                      </p>

                      <p className="mt-1 text-xs text-[var(--tf-muted)]">
                        Due: {formatDate(task?.due_date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:shrink-0">
                    <Badge variant={getStatusVariant(task?.status)}>
                      {String(task?.status || "Scheduled").replaceAll("_", " ")}
                    </Badge>

                    {task?.priority && (
                      <Badge variant={getStatusVariant(task.priority)}>
                        {task.priority}
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
