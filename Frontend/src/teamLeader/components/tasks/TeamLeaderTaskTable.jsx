
import {
  Eye,
  Pencil,
  Trash2,
  CalendarDays,
  UsersRound,
  FolderKanban,
  ClipboardCheck,
} from "lucide-react";

const statusLabels = {
  todo: "To Do",
  in_progress: "In Progress",
  review: "In Review",
  changes_requested: "Changes Requested",
  completed: "Completed",
  cancelled: "Cancelled",
};

const statusStyles = {
  todo: "bg-slate-500/10 text-slate-500",
  in_progress: "bg-blue-500/10 text-blue-500",
  review: "bg-amber-500/10 text-amber-600",
  changes_requested: "bg-orange-500/10 text-orange-600",
  completed: "bg-emerald-500/10 text-emerald-600",
  cancelled: "bg-red-500/10 text-red-500",
};

const priorityStyles = {
  low: "text-slate-500 bg-slate-500/10",
  medium: "text-blue-500 bg-blue-500/10",
  high: "text-orange-500 bg-orange-500/10",
  urgent: "text-red-500 bg-red-500/10",
};

const formatDate = (value) => {
  if (!value) return "No deadline";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getId = (item) => item?.id || item?._id;

const getMemberNames = (task, members = []) => {
  const ids = task.assigned_member_ids || [];

  if (!ids.length) return "Unassigned";

  const names = ids.map((id) => {
    const member = members.find(
      (item) => String(getId(item)) === String(id)
    );
    return member?.name || member?.full_name;
  }).filter(Boolean);

  if (!names.length) return `${ids.length} assigned`;

  return names.length > 2
    ? `${names.slice(0, 2).join(", ")} +${names.length - 2}`
    : names.join(", ");
};

export default function TeamLeaderTaskTable({
  tasks = [],
  members = [],
  loading = false,
  error = "",
  onRetry,
  onView,
  onEdit,
  onDelete,
  onReview,
  onSubmit,
}) {
  if (loading) {
    return (
      <div className="grid gap-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-20 animate-pulse rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)]"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
        <p className="text-sm text-red-500">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 text-sm font-semibold text-[var(--tf-primary)]"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!tasks.length) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--tf-border)] bg-[var(--tf-surface)] px-5 py-14 text-center">
        <ClipboardCheck
          size={34}
          className="mx-auto mb-3 text-[var(--tf-muted)]"
        />
        <h3 className="font-semibold text-[var(--tf-text)]">
          No tasks found
        </h3>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Create a task or change your filters to see tasks here.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left">
          <thead className="border-b border-[var(--tf-border)] bg-[var(--tf-surface-secondary)]">
            <tr className="text-xs uppercase tracking-wide text-[var(--tf-muted)]">
              <th className="px-5 py-4 font-semibold">Task</th>
              <th className="px-5 py-4 font-semibold">Project / Team</th>
              <th className="px-5 py-4 font-semibold">Assigned Members</th>
              <th className="px-5 py-4 font-semibold">Priority</th>
              <th className="px-5 py-4 font-semibold">Progress</th>
              <th className="px-5 py-4 font-semibold">Deadline</th>
              <th className="px-5 py-4 font-semibold">Status</th>
              <th className="px-5 py-4 text-right font-semibold">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--tf-border)]">
            {tasks.map((task) => {
              const taskId = getId(task);
              const overdue =
                task.due_date &&
                new Date(task.due_date) < new Date() &&
                !["completed", "cancelled"].includes(task.status);

              return (
                <tr
                  key={taskId}
                  className="transition hover:bg-[var(--tf-surface-secondary)]/70"
                >
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => onView(task)}
                      className="max-w-[220px] text-left"
                    >
                      <span className="block truncate text-sm font-semibold text-[var(--tf-text)] hover:text-[var(--tf-primary)]">
                        {task.title}
                      </span>
                      <span className="mt-1 block text-xs text-[var(--tf-muted)]">
                        {task.description || "No description"}
                      </span>
                    </button>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2 text-sm text-[var(--tf-text)]">
                      <FolderKanban size={14} className="text-[var(--tf-muted)]" />
                      {task.project_name || task.project?.name || "Project"}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-[var(--tf-muted)]">
                      <UsersRound size={13} />
                      {task.team_name || task.team?.name || "Team"}
                    </div>
                  </td>

                  <td className="max-w-[190px] px-5 py-4 text-sm text-[var(--tf-text)]">
                    <span className="line-clamp-2">
                      {getMemberNames(task, members)}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${priorityStyles[task.priority] || priorityStyles.medium}`}>
                      {task.priority || "medium"}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--tf-surface-secondary)]">
                        <div
                          className="h-full rounded-full bg-[var(--tf-primary)]"
                          style={{ width: `${Math.min(100, Math.max(0, task.progress || 0))}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-[var(--tf-muted)]">
                        {task.progress || 0}%
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className={`flex items-center gap-2 text-xs ${overdue ? "font-semibold text-red-500" : "text-[var(--tf-muted)]"}`}>
                      <CalendarDays size={14} />
                      {formatDate(task.due_date)}
                    </div>
                    {overdue && (
                      <span className="mt-1 block text-[10px] font-semibold text-red-500">
                        OVERDUE
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <span className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold ${statusStyles[task.status] || statusStyles.todo}`}>
                      {statusLabels[task.status] || task.status}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <ActionButton label="View" onClick={() => onView(task)}>
                        <Eye size={15} />
                      </ActionButton>

                      {["todo", "in_progress", "changes_requested"].includes(task.status) && (
                        <ActionButton label="Edit" onClick={() => onEdit(task)}>
                          <Pencil size={15} />
                        </ActionButton>
                      )}

                      {task.status === "review" && task.submission?.reviewer_role === "team_leader" && (
                        <ActionButton label="Review" onClick={() => onReview(task)}>
                          <ClipboardCheck size={15} />
                        </ActionButton>
                      )}

                      {["todo", "in_progress", "changes_requested"].includes(task.status) && (
                        <ActionButton label="Delete" onClick={() => onDelete(task)}>
                          <Trash2 size={15} />
                        </ActionButton>
                      )}

                      {["todo", "in_progress", "changes_requested"].includes(task.status) && (
                        <button
                          type="button"
                          onClick={() => onSubmit(task)}
                          className="rounded-lg px-2 py-2 text-xs font-semibold text-[var(--tf-primary)] hover:bg-[var(--tf-primary)]/10"
                        >
                          Submit
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ActionButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-primary)]/10 hover:text-[var(--tf-primary)]"
    >
      {children}
    </button>
  );
}
