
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

  if (
    normalized.includes("completed") ||
    normalized.includes("delivered") ||
    normalized.includes("approved")
  ) return "success";

  if (
    normalized.includes("overdue") ||
    normalized.includes("cancelled") ||
    normalized.includes("rejected")
  ) return "danger";

  if (
    normalized.includes("review") ||
    normalized.includes("pending") ||
    normalized.includes("hold")
  ) return "warning";

  if (
    normalized.includes("progress") ||
    normalized.includes("active")
  ) return "info";

  return "neutral";
};

export default function ManagerWorkspaceSnapshot({
  stats = {},
  projectSummary = {},
  taskSummary = {},
  upcomingDeadlines = [],
}) {
  const completedTasks = numberValue(
    taskSummary.completed ?? stats.completed_tasks,
  );

  return (
    <div className="space-y-5">
      <Card>
        <SectionHeader
          title="Workspace Snapshot"
          description="Your current workload at a glance."
          icon={Activity}
        />

        <div className="space-y-4 py-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[var(--tf-muted)]">
              Active Projects
            </span>
            <span className="font-semibold text-[var(--tf-text)]">
              {numberValue(projectSummary.active_projects)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[var(--tf-muted)]">
              Pending Reviews
            </span>
            <span className="font-semibold text-[var(--tf-text)]">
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
              {completedTasks}
            </span>
          </div>
        </div>
      </Card>

      <Card>
        <SectionHeader
          title="Upcoming Deadlines"
          description="Tasks with upcoming due dates."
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
              const taskTitle =
                task?.task_title ||
                task?.title ||
                task?.task_name ||
                task?.name ||
                "Untitled task";

              const dueDate =
                task?.due_date ||
                task?.deadline ||
                task?.due_at ||
                task?.end_date;

              const taskId =
                task?.id ||
                task?._id ||
                task?.task_id ||
                `${taskTitle}-${index}`;

              const status = task?.status || "Scheduled";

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
                        {task?.project_name ||
                          task?.project?.name ||
                          "Project not specified"}
                      </p>

                      <p className="mt-1 text-xs text-[var(--tf-muted)]">
                        Due: {formatDate(dueDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:shrink-0">
                    <Badge variant={getStatusVariant(status)}>
                      {String(status).replaceAll("_", " ")}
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
