
import {
  Eye,
  Pencil,
  Users,
  Trash2,
} from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import DataTable from "../../../components/ui/DataTable/DataTable";
import ProgressBar from "../../../components/ui/ProgressBar";

const STATUS_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  review: "In Review",
  changes_requested: "Changes Requested",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_VARIANTS = {
  todo: "neutral",
  in_progress: "info",
  review: "warning",
  changes_requested: "danger",
  completed: "success",
  cancelled: "neutral",
};

const PRIORITY_VARIANTS = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "danger",
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function isOverdue(task) {
  if (!task.due_date) return false;

  if (["completed", "cancelled"].includes(task.status)) {
    return false;
  }

  return new Date(task.due_date).getTime() < Date.now();
}

export default function ManagerTaskTable({
  tasks,
  loading,
  error,
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onRetry,
  onView,
  onEdit,
  onAssign,
  onDelete,
}) {
  const columns = [
    {
      key: "title",
      header: "Task",
      render: (_, task) => (
        <div className="min-w-[190px]">
          <p className="font-semibold text-[var(--tf-text)]">
            {task.title}
          </p>
          <p className="mt-1 line-clamp-1 text-xs text-[var(--tf-muted)]">
            {task.description || "No description"}
          </p>
        </div>
      ),
    },
    {
      key: "project",
      header: "Project",
      render: (_, task) => (
        <span className="text-sm text-[var(--tf-text)]">
          {task.project_name || "Project unavailable"}
        </span>
      ),
    },
    {
      key: "team",
      header: "Team",
      render: (_, task) => (
        <span className="text-sm text-[var(--tf-text)]">
          {task.team_name || "Team unavailable"}
        </span>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (_, task) => (
        <Badge variant={PRIORITY_VARIANTS[task.priority] || "neutral"}>
          {task.priority || "medium"}
        </Badge>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (_, task) => (
        <div className="min-w-[110px]">
          <ProgressBar
            value={Number(task.progress) || 0}
            showLabel
            height={6}
          />
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (_, task) => (
        <div className="flex flex-col items-start gap-1">
          <Badge variant={STATUS_VARIANTS[task.status] || "neutral"}>
            {STATUS_LABELS[task.status] || task.status}
          </Badge>

          {isOverdue(task) && (
            <span className="text-xs font-medium text-[var(--tf-danger)]">
              Overdue
            </span>
          )}
        </div>
      ),
    },
    {
      key: "due_date",
      header: "Due Date",
      render: (_, task) => (
        <span className="whitespace-nowrap text-sm text-[var(--tf-muted)]">
          {formatDate(task.due_date)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (_, task) => (
        <div className="flex min-w-max items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onView(task)}
            title="View task details"
          >
            <Eye size={15} />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(task)}
            title="Edit task"
            disabled={["completed", "cancelled"].includes(task.status)}
          >
            <Pencil size={15} />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onAssign(task)}
            title="Assign team members"
            disabled={["completed", "cancelled"].includes(task.status)}
          >
            <Users size={15} />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(task)}
            title="Delete task"
            disabled={task.status === "review"}
          >
            <Trash2
              size={15}
              className="text-[var(--tf-danger)]"
            />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={tasks}
      loading={loading}
      error={error}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      totalItems={totalItems}
      onPageChange={onPageChange}
      onRetry={onRetry}
      getRowId={(task) => task.id}
      emptyTitle="No tasks found"
      emptyDescription="Tasks assigned to your projects will appear here."
      skeletonRows={5}
    />
  );
}
