
import { Activity, CalendarDays, Clock3 } from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import EmptyState from "../../../components/ui/EmptyState";
import SectionHeader from "../../../components/ui/SectionHeader";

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
  const value = String(status || "").toLowerCase();

  if (value.includes("completed") || value.includes("approved")) {
    return "success";
  }

  if (value.includes("overdue") || value.includes("cancelled")) {
    return "danger";
  }

  if (value.includes("review") || value.includes("pending")) {
    return "warning";
  }

  if (value.includes("progress") || value.includes("active")) {
    return "info";
  }

  return "neutral";
};

export default function MemberWorkspaceSnapshot({
  stats = {},
  deadlines = [],
}) {
  const summary = [
    {
      label: "Tasks To Do",
      value: Number(stats.todo) || 0,
    },
    {
      label: "In Progress",
      value: Number(stats.in_progress_tasks) || 0,
    },
    {
      label: "Pending Review",
      value: Number(stats.review_tasks) || 0,
    },
    {
      label: "Completed",
      value: Number(stats.completed_tasks) || 0,
    },
  ];

  return (
    <div className="space-y-5">
      <Card>
        <SectionHeader
          title="Workspace Snapshot"
          description="Your current workload at a glance."
          icon={Activity}
        />

        <div className="space-y-4 py-5">
          {summary.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3"
            >
              <span className="text-sm text-[var(--tf-muted)]">
                {item.label}
              </span>

              <span className="font-semibold tabular-nums text-[var(--tf-text)]">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionHeader
          title="Upcoming Deadlines"
          description="Your tasks that need attention."
          icon={CalendarDays}
        />

        {deadlines.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No upcoming deadlines"
            description="You have no upcoming task deadlines to display."
          />
        ) : (
          <div className="divide-y divide-[var(--tf-border)]">
            {deadlines.map((task, index) => {
              const title =
                task.task_title ||
                task.title ||
                task.task_name ||
                "Untitled task";

              const dueDate =
                task.due_date ||
                task.deadline ||
                task.due_at;

              const taskId =
                task.id || task._id || `${title}-${index}`;

              return (
                <div
                  key={taskId}
                  className="flex items-start gap-3 py-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-bg)] text-[var(--tf-primary)]">
                    <Clock3 size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                      {title}
                    </p>

                    <p className="mt-1 text-xs text-[var(--tf-muted)]">
                      {task.project_name ||
                        task.project?.name ||
                        "Project"}
                    </p>

                    <p className="mt-1 text-xs text-[var(--tf-muted)]">
                      Due: {formatDate(dueDate)}
                    </p>
                  </div>

                  <Badge variant={getStatusVariant(task.status)}>
                    {String(task.status || "To Do").replaceAll("_", " ")}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
