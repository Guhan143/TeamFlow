
import {
  X,
  Bell,
  CalendarDays,
  FolderKanban,
  CheckCircle2,
  Clock3,
  Tag,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getTypeVariant(type) {
  const variants = {
    task: "info",
    project: "success",
    team: "warning",
    system: "neutral",
  };

  return variants[String(type || "").toLowerCase()] || "neutral";
}

export default function MemberNotificationDetails({
  notification,
  open,
  onClose,
  onMarkAsRead,
  markingAsRead = false,
}) {
  if (!open || !notification) return null;

  const isRead = Boolean(
    notification.is_read ?? notification.read
  );

  const type = notification.notification_type || "general";

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <Card className="tf-anim-up w-full max-w-lg space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
              <Bell size={21} />
            </div>

            <div>
              <h2 className="text-base font-bold text-[var(--tf-text)]">
                Notification Details
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                View your notification information
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification details"
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={getTypeVariant(type)}>
            {String(type).replaceAll("_", " ")}
          </Badge>

          <Badge variant={isRead ? "success" : "warning"}>
            {isRead ? "Read" : "Unread"}
          </Badge>
        </div>

        <div>
          <h3 className="text-lg font-bold text-[var(--tf-text)]">
            {notification.title || "Notification"}
          </h3>

          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[var(--tf-muted)]">
            {notification.message || "No additional message provided."}
          </p>
        </div>

        <div className="space-y-3 border-t border-[var(--tf-border)] pt-4">
          <div className="flex items-center gap-3 text-sm">
            <CalendarDays size={16} className="text-[var(--tf-muted)]" />
            <div>
              <p className="text-xs text-[var(--tf-muted)]">Received</p>
              <p className="mt-1 font-medium text-[var(--tf-text)]">
                {formatDate(notification.created_at)}
              </p>
            </div>
          </div>

          {notification.project_id && (
            <div className="flex items-center gap-3 text-sm">
              <FolderKanban size={16} className="text-[var(--tf-muted)]" />
              <div>
                <p className="text-xs text-[var(--tf-muted)]">Project Reference</p>
                <p className="mt-1 font-medium text-[var(--tf-text)]">
                  {notification.project_name || "Related project"}
                </p>
              </div>
            </div>
          )}

          {notification.task_id && (
            <div className="flex items-center gap-3 text-sm">
              <Tag size={16} className="text-[var(--tf-muted)]" />
              <div>
                <p className="text-xs text-[var(--tf-muted)]">Task Reference</p>
                <p className="mt-1 font-medium text-[var(--tf-text)]">
                  {notification.task_title || "Related task"}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 text-sm">
            {isRead ? (
              <CheckCircle2 size={16} className="text-[var(--tf-success)]" />
            ) : (
              <Clock3 size={16} className="text-[var(--tf-warning)]" />
            )}

            <div>
              <p className="text-xs text-[var(--tf-muted)]">Status</p>
              <p className="mt-1 font-medium text-[var(--tf-text)]">
                {isRead ? "Already read" : "Waiting to be read"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--tf-border)] pt-4">
          {!isRead && (
            <Button
              size="sm"
              onClick={onMarkAsRead}
              loading={markingAsRead}
              disabled={markingAsRead}
            >
              <CheckCircle2 size={15} />
              Mark as read
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </Card>
    </div>
  );
}
