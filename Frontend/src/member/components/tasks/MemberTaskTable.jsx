
import { Eye, CalendarDays, FolderKanban } from "lucide-react";

import DataTable from "../../../components/ui/DataTable/DataTable";
import Badge from "../../../components/ui/Badge";
import ProgressBar from "../../../components/ui/ProgressBar";
import Button from "../../../components/ui/Button";

const statusConfig = {
  todo: { label: "To Do", variant: "neutral" },
  in_progress: { label: "In Progress", variant: "info" },
  review: { label: "In Review", variant: "warning" },
  changes_requested: {
    label: "Changes Requested",
    variant: "danger",
  },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "neutral" },
};

const priorityConfig = {
  low: { label: "Low", variant: "neutral" },
  medium: { label: "Medium", variant: "info" },
  high: { label: "High", variant: "warning" },
  urgent: { label: "Urgent", variant: "danger" },
};

function formatDate(value) {
  if (!value) return "No due date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function isOverdue(task) {
  if (!task.due_date || task.status === "completed" || task.status === "cancelled") {
    return false;
  }

  const dueDate = new Date(task.due_date);
  if (Number.isNaN(dueDate.getTime())) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  dueDate.setHours(0, 0, 0, 0);

  return dueDate < today;
}

export default function MemberTaskTable({
  tasks = [],
  loading = false,
  onView,
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
}) {
  const columns = [
    {
      key: "task",
      header: "Task",
      render: (_, task) => (
        <div className="min-w-[190px] max-w-xs">
          <p className="font-semibold text-[var(--tf-text)]">
            {task.title || "Untitled task"}
          </p>
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--tf-muted)]">
            {task.description || "No description provided"}
          </p>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (_, task) => {
        const config = priorityConfig[task.priority] || priorityConfig.medium;

        return <Badge variant={config.variant}>{config.label}</Badge>;
      },
    },
    {
      key: "status",
      header: "Status",
      render: (_, task) => {
        const config = statusConfig[task.status] || {
          label: task.status || "Unknown",
          variant: "neutral",
        };

        return <Badge variant={config.variant}>{config.label}</Badge>;
      },
    },
    {
      key: "progress",
      header: "Progress",
      render: (_, task) => (
        <div className="min-w-[120px] space-y-2">
          <ProgressBar
            value={task.progress ?? 0}
            color={
              task.status === "completed"
                ? "success"
                : task.status === "review"
                  ? "warning"
                  : "primary"
            }
          />
          <p className="text-xs font-semibold text-[var(--tf-muted)]">
            {Math.min(100, Math.max(0, Number(task.progress) || 0))}%
          </p>
        </div>
      ),
    },
    {
      key: "due_date",
      header: "Due Date",
      render: (_, task) => {
        const overdue = isOverdue(task);

        return (
          <div
            className={`flex items-center gap-2 text-xs ${
              overdue
                ? "font-semibold text-[var(--tf-danger)]"
                : "text-[var(--tf-muted)]"
            }`}
          >
            <CalendarDays size={14} />
            <span>{formatDate(task.due_date)}</span>
            {overdue && <span className="text-[10px]">Overdue</span>}
          </div>
        );
      },
    },
    {
      key: "action",
      header: "Action",
      render: (_, task) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onView?.(task)}
        >
          <Eye size={14} />
          View
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={tasks}
      loading={loading}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      totalItems={totalItems}
      onPageChange={onPageChange}
      getRowId={(task) => task.id}
      emptyTitle="No tasks found"
      emptyDescription="There are no assigned tasks matching your current filters."
      minWidth="850px"
    />
  );
}
