import {
  Eye,
  Pencil,
  Trash2,
  Users,
  Activity,
  Send,
  CheckCircle2,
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
  in_progress: "bg-sky-500/10 text-sky-500",
  review: "bg-amber-500/10 text-amber-600",
  changes_requested: "bg-orange-500/10 text-orange-500",
  completed: "bg-emerald-500/10 text-emerald-500",
  cancelled: "bg-red-500/10 text-red-500",
};

const priorityStyles = {
  low: "text-slate-500",
  medium: "text-sky-500",
  high: "text-orange-500",
  urgent: "text-red-500",
};

function ActionButton({ title, onClick, children, danger = false }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`rounded-lg p-2 transition hover:bg-[var(--tf-surface-secondary)] ${
        danger ? "text-red-500" : "text-[var(--tf-muted)]"
      }`}
    >
      {children}
    </button>
  );
}

export default function TaskTable({
  tasks = [],
  loading,
  permissions,
  onView,
  onEdit,
  onAssign,
  onProgress,
  onSubmit,
  onReview,
  onDelete,
}) {
  if (loading) {
    return (
      <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-8 text-center text-[var(--tf-muted)]">
        Loading tasks...
      </div>
    );
  }

  if (!tasks.length) {
    return (
      <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-10 text-center">
        <p className="font-semibold text-[var(--tf-text)]">No tasks found</p>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Try changing your filters or create a new task.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-[var(--tf-surface-secondary)] text-xs uppercase text-[var(--tf-muted)]">
            <tr>
              <th className="px-5 py-4">Task</th>
              <th className="px-5 py-4">Priority</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Progress</th>
              <th className="px-5 py-4">Due date</th>
              <th className="px-5 py-4">Assigned</th>
              <th className="px-5 py-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--tf-border)]">
            {tasks.map((task) => (
              <tr
                key={task.id}
                className="hover:bg-[var(--tf-surface-secondary)]/50"
              >
                <td className="px-5 py-4">
                  <p className="font-semibold text-[var(--tf-text)]">
                    {task.title}
                  </p>
                  <p className="mt-1 max-w-xs truncate text-xs text-[var(--tf-muted)]">
                    {task.description || "No description"}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`font-semibold capitalize ${priorityStyles[task.priority] || ""}`}
                  >
                    {task.priority}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[task.status] || ""}`}
                  >
                    {statusLabels[task.status] || task.status}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-[var(--tf-surface-secondary)]">
                      <div
                        className="h-full rounded-full bg-[var(--tf-primary)]"
                        style={{ width: `${task.progress || 0}%` }}
                      />
                    </div>
                    <span className="text-xs text-[var(--tf-muted)]">
                      {task.progress || 0}%
                    </span>
                  </div>
                </td>

                <td className="px-5 py-4 text-[var(--tf-muted)]">
                  {task.due_date
                    ? new Date(task.due_date).toLocaleDateString("en-IN")
                    : "—"}
                </td>

                <td className="px-5 py-4 text-[var(--tf-muted)]">
                  {task.assigned_member_ids?.length || 0} member(s)
                </td>

                <td className="px-5 py-4">
                  <div className="flex justify-end gap-1">
                    <ActionButton
                      title="View task"
                      onClick={() => onView(task)}
                    >
                      <Eye size={17} />
                    </ActionButton>

                    {permissions.canEdit && (
                      <ActionButton
                        title="Edit task"
                        onClick={() => onEdit(task)}
                      >
                        <Pencil size={17} />
                      </ActionButton>
                    )}

                    {permissions.canAssign && (
                      <ActionButton
                        title="Assign members"
                        onClick={() => onAssign(task)}
                      >
                        <Users size={17} />
                      </ActionButton>
                    )}

                    {permissions.canUpdateProgress &&
                      task.status !== "review" &&
                      !["completed", "cancelled"].includes(task.status) && (
                        <ActionButton
                          title="Update progress"
                          onClick={() => onProgress(task)}
                        >
                          <Activity size={17} />
                        </ActionButton>
                      )}

                    {permissions.canSubmit &&
                      task.status !== "review" &&
                      !["completed", "cancelled"].includes(task.status) && (
                        <ActionButton
                          title="Submit task"
                          onClick={() => onSubmit(task)}
                        >
                          <Send size={17} />
                        </ActionButton>
                      )}

                    {permissions.canReview && task.status === "review" && (
                      <ActionButton
                        title="Review submission"
                        onClick={() => onReview(task)}
                      >
                        <CheckCircle2 size={17} />
                      </ActionButton>
                    )}

                    {permissions.canDelete && task.status !== "review" && (
                      <ActionButton
                        title="Delete task"
                        danger
                        onClick={() => onDelete(task)}
                      >
                        <Trash2 size={17} />
                      </ActionButton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
