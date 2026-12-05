
import {
  Bell,
  Check,
  CheckCheck,
  ClipboardList,
  FolderKanban,
  Trash2,
  UserRound,
  Clock3,
  Loader2,
} from "lucide-react";

import Badge from "../ui/Badge";

const typeConfig = {
  task: {
    label: "Task",
    icon: ClipboardList,
    variant: "info",
  },
  task_assigned: {
    label: "Task",
    icon: ClipboardList,
    variant: "info",
  },
  task_submitted: {
    label: "Task submitted",
    icon: ClipboardList,
    variant: "info",
  },
  task_approved: {
    label: "Task approved",
    icon: CheckCheck,
    variant: "success",
  },
  project: {
    label: "Project",
    icon: FolderKanban,
    variant: "success",
  },
  project_assigned: {
    label: "Project",
    icon: FolderKanban,
    variant: "success",
  },
  team: {
    label: "Team",
    icon: UserRound,
    variant: "warning",
  },
  system: {
    label: "System",
    icon: Bell,
    variant: "neutral",
  },
  new_comment: {
    label: "Comment",
    icon: Bell,
    variant: "info",
  },
  mention: {
    label: "Mention",
    icon: UserRound,
    variant: "info",
  },
};

const getId = (notification) =>
  String(notification?.id || notification?._id || "");

const formatLabel = (value = "") =>
  String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export default function NotificationItem({
  notification,
  onMarkRead,
  onDelete,
  compact = false,
  actionId = null,
  actionsDisabled = false,
}) {
  const notificationId = getId(notification);

  const notificationType =
    notification.notification_type || "system";

  const config =
    typeConfig[notificationType] || {
      label: formatLabel(notificationType),
      icon: Bell,
      variant: "neutral",
    };

  const Icon = config.icon;
  const isRead = Boolean(notification.is_read);
  const isBusy = String(actionId || "") === notificationId;

  return (
    <div
      className="group relative rounded-xl border p-4 transition"
      style={{
        borderColor: isRead
          ? "var(--tf-border)"
          : "color-mix(in srgb, var(--tf-primary) 35%, var(--tf-border))",
        backgroundColor: isRead
          ? "var(--tf-surface)"
          : "color-mix(in srgb, var(--tf-primary) 5%, var(--tf-surface))",
      }}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div
          className="shrink-0 rounded-xl p-2.5"
          style={{
            backgroundColor: "var(--tf-surface-secondary)",
            color: isRead ? "var(--tf-muted)" : "var(--tf-primary)",
          }}
        >
          <Icon size={19} />
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-[var(--tf-text)]">
              {notification.title || "Notification"}
            </h3>

            {!isRead && (
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--tf-primary)" }}
                title="Unread"
              />
            )}
          </div>

          <p
            className={`mt-1 text-sm leading-6 text-[var(--tf-muted)] ${
              compact ? "line-clamp-2" : ""
            }`}
          >
            {notification.message || "No message provided."}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant={config.variant}>
              {config.label}
            </Badge>

            <span className="inline-flex items-center gap-1 text-xs text-[var(--tf-muted)]">
              <Clock3 size={12} />
              {formatDate(notification.created_at)}
            </span>
          </div>

          {/* Actions */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {!isRead ? (
              <button
                type="button"
                onClick={() => onMarkRead?.(notificationId)}
                disabled={isBusy || actionsDisabled || !notificationId}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--tf-primary) 10%, var(--tf-surface))",
                  color: "var(--tf-primary)",
                }}
              >
                {isBusy ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Check size={13} />
                )}
                Mark as read
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--tf-success)]">
                <CheckCheck size={13} />
                Read
              </span>
            )}

            <button
              type="button"
              onClick={() => onDelete?.(notificationId)}
              disabled={isBusy || actionsDisabled || !notificationId}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--tf-danger)] transition hover:bg-[var(--tf-danger)]/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Trash2 size={13} />
              )}
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
