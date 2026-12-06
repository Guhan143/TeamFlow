
import {
  Eye,
  Pencil,
  Trash2,
  Users,
  Activity,
  Send,
  CheckCircle2,
  CalendarDays,
  ClipboardList,
  AlertCircle,
} from "lucide-react";

import DataTable from "../ui/DataTable/DataTable";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ProgressBar from "../ui/ProgressBar";

const statusConfig = {
  todo: {
    label: "To Do",
    variant: "neutral",
  },
  in_progress: {
    label: "In Progress",
    variant: "info",
  },
  review: {
    label: "In Review",
    variant: "warning",
  },
  changes_requested: {
    label: "Changes Requested",
    variant: "warning",
  },
  completed: {
    label: "Completed",
    variant: "success",
  },
  cancelled: {
    label: "Cancelled",
    variant: "danger",
  },
};

const priorityConfig = {
  low: {
    label: "Low",
    variant: "neutral",
  },
  medium: {
    label: "Medium",
    variant: "info",
  },
  high: {
    label: "High",
    variant: "warning",
  },
  urgent: {
    label: "Urgent",
    variant: "danger",
  },
};

function StatusBadge({ status }) {
  const config = statusConfig[status];

  return (
    <Badge variant={config?.variant || "neutral"}>
      {config?.label || status || "Unknown"}
    </Badge>
  );
}

function PriorityBadge({ priority }) {
  const config = priorityConfig[priority];

  return (
    <Badge variant={config?.variant || "neutral"}>
      {config?.label || priority || "Not set"}
    </Badge>
  );
}

function TaskDetails({ task, onView }) {
  return (
    <button
      type="button"
      onClick={() => onView(task)}
      className="block max-w-[280px] rounded-md text-left transition-colors hover:text-[var(--tf-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary)]"
    >
      <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
        {task.title || "Untitled task"}
      </p>

      <p className="mt-1 truncate text-xs text-[var(--tf-muted)]">
        {task.description || "No description provided"}
      </p>
    </button>
  );
}

function DueDate({ date, status }) {
  if (!date) {
    return (
      <span className="text-xs text-[var(--tf-muted)]">
        No due date
      </span>
    );
  }

  const dueDate = new Date(date);

  if (Number.isNaN(dueDate.getTime())) {
    return (
      <span className="text-xs text-[var(--tf-muted)]">
        Invalid date
      </span>
    );
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isOverdue =
    dueDate < today &&
    !["completed", "cancelled"].includes(status);

  return (
    <div
      className={`inline-flex items-center gap-2 whitespace-nowrap text-xs ${
        isOverdue
          ? "font-semibold text-[var(--tf-danger)]"
          : "text-[var(--tf-muted)]"
      }`}
    >
      {isOverdue ? (
        <AlertCircle size={14} />
      ) : (
        <CalendarDays size={14} />
      )}

      <span>
        {dueDate.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}
      </span>

      {isOverdue && (
        <Badge variant="danger" className="text-[10px]">
          Overdue
        </Badge>
      )}
    </div>
  );
}

function AssignedMembers({ task }) {
  const count = task.assigned_member_ids?.length || 0;

  return (
    <div className="inline-flex items-center gap-2 whitespace-nowrap">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]">
        <Users size={15} />
      </div>

      <div>
        <p className="text-sm font-semibold text-[var(--tf-text)]">
          {count}
        </p>

        <p className="text-[10px] text-[var(--tf-muted)]">
          {count === 1 ? "Member" : "Members"}
        </p>
      </div>
    </div>
  );
}

function TaskProgress({ progress = 0 }) {
  const value = Math.min(
    100,
    Math.max(0, Number(progress) || 0),
  );

  const color =
    value >= 100 ? "success" : "primary";

  return (
    <div className="w-32">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-[var(--tf-text)]">
          {value}%
        </span>

        <span className="text-[10px] text-[var(--tf-muted)]">
          Complete
        </span>
      </div>

      <ProgressBar
        value={value}
        color={color}
        height="h-1.5"
      />
    </div>
  );
}

function ActionButton({
  title,
  onClick,
  children,
  danger = false,
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`h-8 w-8 !p-0 ${
        danger
          ? "text-[var(--tf-danger)] hover:bg-[var(--tf-danger)]/10"
          : "text-[var(--tf-muted)] hover:text-[var(--tf-primary)]"
      }`}
    >
      {children}
    </Button>
  );
}

function TaskActions({
  task,
  permissions,
  onView,
  onEdit,
  onAssign,
  onProgress,
  onSubmit,
  onReview,
  onDelete,
}) {
  const canChangeProgress =
    permissions.canUpdateProgress &&
    task.status !== "review" &&
    !["completed", "cancelled"].includes(task.status);

  const canSubmit =
    permissions.canSubmit &&
    task.status !== "review" &&
    !["completed", "cancelled"].includes(task.status);

  return (
    <div className="flex items-center justify-end gap-1">
      <ActionButton
        title="View task"
        onClick={() => onView(task)}
      >
        <Eye size={16} />
      </ActionButton>

      {permissions.canEdit && (
        <ActionButton
          title="Edit task"
          onClick={() => onEdit(task)}
        >
          <Pencil size={16} />
        </ActionButton>
      )}

      {permissions.canAssign && (
        <ActionButton
          title="Assign members"
          onClick={() => onAssign(task)}
        >
          <Users size={16} />
        </ActionButton>
      )}

      {canChangeProgress && (
        <ActionButton
          title="Update progress"
          onClick={() => onProgress(task)}
        >
          <Activity size={16} />
        </ActionButton>
      )}

      {canSubmit && (
        <ActionButton
          title="Submit task"
          onClick={() => onSubmit(task)}
        >
          <Send size={16} />
        </ActionButton>
      )}

      {permissions.canReview && task.status === "review" && (
        <ActionButton
          title="Review submission"
          onClick={() => onReview(task)}
        >
          <CheckCircle2 size={16} />
        </ActionButton>
      )}

      {permissions.canDelete && task.status !== "review" && (
        <ActionButton
          title="Delete task"
          danger
          onClick={() => onDelete(task)}
        >
          <Trash2 size={16} />
        </ActionButton>
      )}
    </div>
  );
}

export default function TaskTable({
  tasks = [],
  loading = false,
  error = "",
  permissions = {},
  onView,
  onEdit,
  onAssign,
  onProgress,
  onSubmit,
  onReview,
  onDelete,
  onRetry,
}) {
  const columns = [
    {
      key: "task",
      header: "Task Details",
      accessor: (task) => task.title,
      render: (_, task) => (
        <TaskDetails task={task} onView={onView} />
      ),
    },
    {
      key: "priority",
      header: "Priority",
      accessor: (task) => task.priority,
      render: (priority) => (
        <PriorityBadge priority={priority} />
      ),
    },
    {
      key: "status",
      header: "Status",
      accessor: (task) => task.status,
      render: (status) => (
        <StatusBadge status={status} />
      ),
    },
    {
      key: "progress",
      header: "Progress",
      accessor: (task) => task.progress,
      render: (progress) => (
        <TaskProgress progress={progress} />
      ),
    },
    {
      key: "due_date",
      header: "Due Date",
      accessor: (task) => task.due_date,
      render: (date, task) => (
        <DueDate date={date} status={task.status} />
      ),
    },
    {
      key: "assigned",
      header: "Assigned",
      accessor: (task) => task.assigned_member_ids,
      render: (_, task) => (
        <AssignedMembers task={task} />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      render: (_, task) => (
        <TaskActions
          task={task}
          permissions={permissions}
          onView={onView}
          onEdit={onEdit}
          onAssign={onAssign}
          onProgress={onProgress}
          onSubmit={onSubmit}
          onReview={onReview}
          onDelete={onDelete}
        />
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={tasks}
      loading={loading}
      error={error}
      onRetry={onRetry}
      getRowId={(task) => task.id}
      minWidth="1050px"
      emptyTitle="No tasks found"
      emptyDescription="There are no tasks matching your current filters. Try adjusting your search or filters."
      skeletonRows={5}
    />
  );
}
