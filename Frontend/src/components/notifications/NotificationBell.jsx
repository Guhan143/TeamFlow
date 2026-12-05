
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  ExternalLink,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import Badge from "../ui/Badge";
import NotificationItem from "./NotificationItem";
import notificationService from "../../services/notificationService";

const getId = (item) => String(item?.id || item?._id || "");

const getItems = (response) => {
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.notifications)) return response.notifications;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.data?.notifications)) {
    return response.data.notifications;
  }
  return [];
};

const getUnreadCount = (response) =>
  Number(
    response?.unread_count ??
    response?.count ??
    response?.data?.unread_count ??
    response?.data?.count ??
    0
  ) || 0;

export default function NotificationBell() {
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotificationData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [listResponse, countResponse] = await Promise.all([
        notificationService.getNotifications({
          skip: 0,
          limit: 5,
        }),
        notificationService.getUnreadCount(),
      ]);

      setNotifications(getItems(listResponse));
      setUnreadCount(getUnreadCount(countResponse));
    } catch (error) {
      console.error("Unable to load notifications:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotificationData();
  }, [fetchNotificationData]);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);

    if (nextOpen) {
      fetchNotificationData(true);
    }
  };

  const handleMarkRead = async (notificationId) => {
    if (!notificationId || actionId || markingAll) return;

    const notification = notifications.find(
      (item) => getId(item) === String(notificationId)
    );

    if (!notification || notification.is_read) return;

    try {
      setActionId(notificationId);

      await notificationService.markAsRead(notificationId);

      setNotifications((previous) =>
        previous.map((item) =>
          getId(item) === String(notificationId)
            ? { ...item, is_read: true }
            : item
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Unable to mark notification as read:", error);
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (notificationId) => {
    if (!notificationId || actionId || markingAll) return;

    const deletedItem = notifications.find(
      (item) => getId(item) === String(notificationId)
    );

    try {
      setActionId(notificationId);

      await notificationService.deleteNotification(notificationId);

      setNotifications((previous) =>
        previous.filter(
          (item) => getId(item) !== String(notificationId)
        )
      );

      if (deletedItem && !deletedItem.is_read) {
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }
    } catch (error) {
      console.error("Unable to delete notification:", error);
    } finally {
      setActionId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll || actionId) return;

    try {
      setMarkingAll(true);

      await notificationService.markAllAsRead();

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Unable to mark all notifications as read:", error);
    } finally {
      setMarkingAll(false);
    }
  };

  const handleViewAll = () => {
    setOpen(false);
    navigate("/notifications");
  };

  return (
    <div className="relative">
      {/* Notification trigger */}
      <button
        type="button"
        onClick={handleToggle}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
        aria-label="Open notifications"
        aria-expanded={open}
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span
            className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
            style={{ backgroundColor: "var(--tf-danger)" }}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* Outside click overlay */}
          <button
            type="button"
            aria-label="Close notifications"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />

          {/* Dropdown */}
          <div
            className="absolute right-0 z-50 mt-3 w-[min(92vw,420px)] overflow-hidden rounded-2xl border shadow-xl"
            style={{
              backgroundColor: "var(--tf-surface)",
              borderColor: "var(--tf-border)",
              boxShadow: "0 16px 45px rgba(0,0,0,0.15)",
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between border-b p-4"
              style={{ borderColor: "var(--tf-border)" }}
            >
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-[var(--tf-text)]">
                    Notifications
                  </h3>

                  {unreadCount > 0 && (
                    <Badge variant="info">
                      {unreadCount} unread
                    </Badge>
                  )}
                </div>

                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Your latest workspace updates
                </p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => fetchNotificationData(true)}
                  disabled={refreshing || loading}
                  className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] disabled:opacity-50"
                  aria-label="Refresh notifications"
                >
                  <RefreshCw
                    size={16}
                    className={refreshing ? "animate-spin" : ""}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)]"
                  aria-label="Close"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Mark all */}
            {unreadCount > 0 && (
              <div
                className="flex justify-end border-b px-4 py-2"
                style={{ borderColor: "var(--tf-border)" }}
              >
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={markingAll || Boolean(actionId)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--tf-primary)] hover:underline disabled:opacity-50"
                >
                  {markingAll ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <CheckCheck size={14} />
                  )}
                  Mark all as read
                </button>
              </div>
            )}

            {/* Notification items */}
            <div className="max-h-[420px] space-y-3 overflow-y-auto p-3">
              {loading && notifications.length === 0 ? (
                <div className="flex flex-col items-center py-8">
                  <Loader2
                    size={24}
                    className="animate-spin text-[var(--tf-primary)]"
                  />
                  <p className="mt-3 text-sm text-[var(--tf-muted)]">
                    Loading notifications...
                  </p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="py-10 text-center">
                  <Bell
                    size={27}
                    className="mx-auto text-[var(--tf-muted)]"
                  />

                  <p className="mt-3 text-sm text-[var(--tf-muted)]">
                    No notifications yet.
                  </p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <NotificationItem
                    key={getId(notification)}
                    notification={notification}
                    onMarkRead={handleMarkRead}
                    onDelete={handleDelete}
                    compact
                    actionId={actionId}
                    actionsDisabled={markingAll}
                  />
                ))
              )}
            </div>

            {/* Footer */}
            <div
              className="border-t p-3"
              style={{ borderColor: "var(--tf-border)" }}
            >
              <button
                type="button"
                onClick={handleViewAll}
                className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--tf-text)] transition hover:opacity-80"
                style={{ backgroundColor: "var(--tf-surface-secondary)" }}
              >
                View all notifications
                <ExternalLink size={15} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
