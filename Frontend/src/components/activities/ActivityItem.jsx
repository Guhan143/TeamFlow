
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
  },
  task_created: {
    icon: ClipboardList,
    color: "text-blue-500",
  },
  task_assigned: {
    icon: User,
    color: "text-indigo-500",
  },
  task_submitted: {
    icon: CheckCircle2,
    color: "text-emerald-500",
  },
  task_updated: {
    icon: Pencil,
    color: "text-amber-500",
  },
  task_deleted: {
    icon: Trash2,
    color: "text-red-500",
  },
  comment_created: {
    icon: MessageSquare,
    color: "text-purple-500",
  },
};

function formatDate(date) {
  if (!date) return "Unknown date";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ActivityItem({ activity }) {
  const config = actionConfig[activity.action] || {
    icon: Activity,
    color: "text-gray-500",
  };

  const Icon = config.icon;

  return (
    <div className="relative flex gap-4 pb-6 last:pb-0">
      <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--tf-border)] bg-[var(--tf-surface)]">
        <Icon size={18} className={config.color} />
      </div>

      <div className="min-w-0 flex-1 pt-1">
        <p className="text-sm font-medium text-[var(--tf-text)]">
          {activity.message}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--tf-muted)]">
          <span className="inline-flex items-center gap-1">
            <User size={13} />
            User: {activity.user_id}
          </span>

          <span>•</span>

          <span className="inline-flex items-center gap-1">
            <Clock size={13} />
            {formatDate(activity.created_at)}
          </span>
        </div>
      </div>
    </div>
  );
}
