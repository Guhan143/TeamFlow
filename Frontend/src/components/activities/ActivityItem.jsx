
import {
  FolderKanban,
  ClipboardList,
  User,
  CheckCircle2,
  Pencil,
  Trash2,
  MessageSquare,
  Clock,
  Activity,
} from "lucide-react";

const actionConfig = {
  project_created: {
    icon: FolderKanban,
    color: "text-blue-500",
    background: "bg-blue-500/10",
  },
  task_created: {
    icon: ClipboardList,
    color: "text-blue-500",
    background: "bg-blue-500/10",
  },
  task_assigned: {
    icon: User,
    color: "text-indigo-500",
    background: "bg-indigo-500/10",
  },
  task_submitted: {
    icon: CheckCircle2,
    color: "text-emerald-500",
    background: "bg-emerald-500/10",
  },
  task_updated: {
    icon: Pencil,
    color: "text-amber-500",
    background: "bg-amber-500/10",
  },
  task_deleted: {
    icon: Trash2,
    color: "text-red-500",
    background: "bg-red-500/10",
  },
   task_comment_added: {
    icon: MessageSquare,
    color: "text-purple-500",
    background: "bg-purple-500/10",
  },
  comment_created: {
    icon: MessageSquare,
    color: "text-purple-500",
    background: "bg-purple-500/10",
  },
};

function formatDate(date) {
  if (!date) return "Unknown date";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Unknown date";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ActivityItem({ activity = {} }) {
  const config = actionConfig[activity.action] || {
    icon: Activity,
    color: "text-[var(--tf-muted)]",
    background: "bg-[var(--tf-surface-secondary)]",
  };

  const Icon = config.icon;

  // The current backend returns user_id, not user_name.
  const actor = activity.user_name || null;

  return (
    <div className="relative flex gap-4 pb-7 last:pb-0">
      {/* ICON */}
      <div
        className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--tf-border)] ${config.background}`}
      >
        <Icon
          size={18}
          className={config.color}
        />
      </div>

      {/* CONTENT */}
      <div className="min-w-0 flex-1 pt-1">
        <p className="break-words text-sm font-medium leading-6 text-[var(--tf-text)]">
          {activity.message || "An activity was recorded."}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--tf-muted)]">
          {/* ACTOR */}
          <span className="inline-flex items-center gap-1.5">
            <User size={13} />
            {actor || (
              activity.user_id
                ? `User ID: ${activity.user_id}`
                : "Unknown user"
            )}
          </span>

          {/* DATE */}
          <span className="inline-flex items-center gap-1.5">
            <Clock size={13} />
            {formatDate(activity.created_at)}
          </span>
        </div>
      </div>
    </div>
  );
}
