
import { Bell, Inbox, Loader2 } from "lucide-react";

import NotificationItem from "./NotificationItem";

const getId = (notification) =>
  String(notification?.id || notification?._id || "");

export default function NotificationList({
  notifications = [],
  loading = false,
  filter,
  onMarkRead,
  onDelete,
  actionId = null,
  actionsDisabled = false,
}) {
  if (loading && notifications.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] py-16 text-center">
        <Loader2
          size={30}
          className="mx-auto animate-spin text-[var(--tf-primary)]"
        />

        <p className="mt-4 text-sm text-[var(--tf-muted)]">
          Loading notifications...
        </p>
      </div>
    );
  }

  if (!notifications.length) {
    const isUnread = filter === "unread";

    return (
      <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]">
          {isUnread ? <Bell size={25} /> : <Inbox size={25} />}
        </div>

        <h3 className="mt-4 font-semibold text-[var(--tf-text)]">
          {isUnread ? "You're all caught up!" : "No notifications yet"}
        </h3>

        <p className="mt-2 text-sm text-[var(--tf-muted)]">
          {isUnread
            ? "You don't have any unread notifications."
            : "Your workspace notifications will appear here."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {notifications.map((notification) => (
        <NotificationItem
          key={getId(notification)}
          notification={notification}
          onMarkRead={onMarkRead}
          onDelete={onDelete}
          actionId={actionId}
          actionsDisabled={actionsDisabled}
        />
      ))}
    </div>
  );
}
