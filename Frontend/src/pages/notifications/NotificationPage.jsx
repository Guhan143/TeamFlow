
import { useCallback, useEffect, useState } from "react";

import {
  AlertCircle,
  Bell,
  CheckCheck,
  Filter,
  Inbox,
  RefreshCw,
  X,
} from "lucide-react";

import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import PageHeader from "../../../components/common/PageHeader";

import NotificationList from "../../../components/notifications/NotificationList";
import NotificationPagination from "../../../components/notifications/NotificationPagination";

import notificationService from "../../../services/notificationService";

const PAGE_SIZE = 20;

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const getErrorMessage = (err, fallback) => {
  const detail =
    err?.response?.data?.detail ||
    err?.response?.data?.message;

  return typeof detail === "string" ? detail : fallback;
};

const getListItems = (response) => {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.items)) {
    return response.items;
  }

  if (Array.isArray(response?.notifications)) {
    return response.notifications;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.data?.items)) {
    return response.data.items;
  }

  if (Array.isArray(response?.data?.notifications)) {
    return response.data.notifications;
  }

  return [];
};

const getTotal = (response) => {
  const value =
    response?.total ??
    response?.data?.total ??
    0;

  return Number(value) || 0;
};

const getUnreadCount = (response) => {
  const value =
    response?.unread_count ??
    response?.count ??
    response?.data?.unread_count ??
    response?.data?.count ??
    0;

  return Number(value) || 0;
};

// --------------------------------------------------
// Filter Tab
// --------------------------------------------------

const FilterTab = ({
  active,
  icon: Icon,
  label,
  count,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition ${
      active
        ? "border-[var(--tf-primary)] bg-[var(--tf-primary)] text-white shadow-sm"
        : "border-[var(--tf-border)] bg-[var(--tf-card)] text-[var(--tf-muted)] hover:border-[var(--tf-primary)] hover:text-[var(--tf-primary)]"
    }`}
  >
    <Icon size={16} />

    {label}

    {count !== undefined && (
      <span
        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
          active
            ? "bg-white/20 text-white"
            : "bg-[var(--tf-muted)]/10 text-[var(--tf-muted)]"
        }`}
      >
        {count}
      </span>
    )}
  </button>
);

// --------------------------------------------------
// Admin Notifications Page
// --------------------------------------------------

export default function AdminNotifications() {
  // -----------------------------------------------
  // Data
  // -----------------------------------------------

  const [notifications, setNotifications] = useState([]);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  // -----------------------------------------------
  // Filters and pagination
  // -----------------------------------------------

  const [filter, setFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  // -----------------------------------------------
  // Loading states
  // -----------------------------------------------

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [actionId, setActionId] = useState(null);

  // -----------------------------------------------
  // Error
  // -----------------------------------------------

  const [error, setError] = useState("");

  // -----------------------------------------------
  // Pagination
  // -----------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  // -----------------------------------------------
  // Fetch Notifications
  // -----------------------------------------------

  const fetchNotifications = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const skip = (currentPage - 1) * PAGE_SIZE;

        const [listResponse, countResponse] =
          await Promise.all([
            notificationService.getNotifications({
              skip,
              limit: PAGE_SIZE,
              unread_only: filter === "unread",
            }),

            notificationService.getUnreadCount(),
          ]);

        setNotifications(getListItems(listResponse));
        setTotal(getTotal(listResponse));
        setUnreadCount(getUnreadCount(countResponse));
      } catch (err) {
        console.error(
          "Admin notification fetch error:",
          err
        );

        setError(
          getErrorMessage(
            err,
            "Unable to load notifications. Please try again."
          )
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [currentPage, filter]
  );

  // -----------------------------------------------
  // Initial Load / Filter / Page Changes
  // -----------------------------------------------

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // -----------------------------------------------
  // Filter Change
  // -----------------------------------------------

  const handleFilterChange = (value) => {
    if (value === filter) return;

    setFilter(value);
    setCurrentPage(1);
    setError("");
  };

  // -----------------------------------------------
  // Pagination
  // -----------------------------------------------

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages) return;

    setCurrentPage(page);
  };

  // -----------------------------------------------
  // Mark One Notification as Read
  // -----------------------------------------------

  const handleMarkRead = async (notificationId) => {
    if (
      !notificationId ||
      actionId ||
      markingAll
    ) {
      return;
    }

    try {
      setActionId(notificationId);
      setError("");

      await notificationService.markAsRead(
        notificationId
      );

      await fetchNotifications(true);
    } catch (err) {
      console.error(
        "Admin mark notification read error:",
        err
      );

      setError(
        getErrorMessage(
          err,
          "Unable to mark notification as read."
        )
      );
    } finally {
      setActionId(null);
    }
  };

  // -----------------------------------------------
  // Mark All Notifications as Read
  // -----------------------------------------------

  const handleMarkAllRead = async () => {
    if (
      unreadCount === 0 ||
      markingAll ||
      actionId
    ) {
      return;
    }

    try {
      setMarkingAll(true);
      setError("");

      await notificationService.markAllAsRead();

      setUnreadCount(0);
      setCurrentPage(1);

      // If already on page one, changing the page
      // will not trigger another fetch automatically.
      if (currentPage === 1) {
        await fetchNotifications(true);
      }
    } catch (err) {
      console.error(
        "Admin mark all notifications read error:",
        err
      );

      setError(
        getErrorMessage(
          err,
          "Unable to mark all notifications as read."
        )
      );
    } finally {
      setMarkingAll(false);
    }
  };

  // -----------------------------------------------
  // Delete Notification
  // -----------------------------------------------

  const handleDelete = async (notificationId) => {
    if (
      !notificationId ||
      actionId ||
      markingAll
    ) {
      return;
    }

    try {
      setActionId(notificationId);
      setError("");

      await notificationService.deleteNotification(
        notificationId
      );

      const remainingItems = notifications.length - 1;

      // Move to previous page if deleting
      // the last notification on the current page.
      if (
        remainingItems === 0 &&
        currentPage > 1
      ) {
        setCurrentPage((previous) => previous - 1);
        return;
      }

      await fetchNotifications(true);
    } catch (err) {
      console.error(
        "Admin delete notification error:",
        err
      );

      setError(
        getErrorMessage(
          err,
          "Unable to delete notification."
        )
      );
    } finally {
      setActionId(null);
    }
  };

  // -----------------------------------------------
  // Refresh
  // -----------------------------------------------

  const handleRefresh = () => {
    if (loading || refreshing || markingAll || actionId) {
      return;
    }

    fetchNotifications(true);
  };

  // -----------------------------------------------
  // UI
  // -----------------------------------------------

  const isBusy = loading || refreshing;

  return (
    <div className="w-full min-w-0 space-y-6">

      {/* -----------------------------------------
          Page Header
      ----------------------------------------- */}

      <PageHeader
        title="Notifications"
        description="Stay updated with system activities, users, teams and projects."
        icon={Bell}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={handleRefresh}
              disabled={
                isBusy ||
                markingAll ||
                Boolean(actionId)
              }
            >
              <RefreshCw
                size={16}
                className={
                  isBusy ? "animate-spin" : ""
                }
              />

              Refresh
            </Button>

            <Button
              type="button"
              variant="primary"
              onClick={handleMarkAllRead}
              disabled={
                unreadCount === 0 ||
                markingAll ||
                Boolean(actionId)
              }
              loading={markingAll}
            >
              <CheckCheck size={17} />

              Mark all as read
            </Button>
          </>
        }
      />

      {/* -----------------------------------------
          Error Message
      ----------------------------------------- */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[var(--tf-danger)]/20 bg-[var(--tf-danger)]/5 p-4"
        >
          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0 text-[var(--tf-danger)]"
          />

          <p className="min-w-0 flex-1 text-sm font-medium text-[var(--tf-danger)]">
            {error}
          </p>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </Button>
        </div>
      )}

      {/* -----------------------------------------
          Notification Filters
      ----------------------------------------- */}

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-2 text-[var(--tf-text)]">
            <Filter size={18} />

            <h2 className="font-semibold">
              Filter Notifications
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">

            <FilterTab
              active={filter === "all"}
              icon={Inbox}
              label="All Notifications"
              count={
                filter === "all" ? total : undefined
              }
              onClick={() =>
                handleFilterChange("all")
              }
            />

            <FilterTab
              active={filter === "unread"}
              icon={Bell}
              label="Unread"
              count={unreadCount}
              onClick={() =>
                handleFilterChange("unread")
              }
            />

          </div>
        </div>
      </Card>

      {/* -----------------------------------------
          Notification List
      ----------------------------------------- */}

      <Card>

        <div className="mb-5 flex items-center justify-between gap-3">

          <div className="min-w-0">

            <h2 className="text-lg font-semibold text-[var(--tf-text)]">
              {filter === "unread"
                ? "Unread Notifications"
                : "All Notifications"}
            </h2>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              {total.toLocaleString("en-IN")}{" "}
              {total === 1
                ? "notification"
                : "notifications"}{" "}
              found
            </p>

          </div>

          {refreshing && (
            <RefreshCw
              size={18}
              className="shrink-0 animate-spin text-[var(--tf-primary)]"
              aria-label="Refreshing notifications"
            />
          )}

        </div>

        <NotificationList
          notifications={notifications}
          loading={loading}
          filter={filter}
          onMarkRead={handleMarkRead}
          onDelete={handleDelete}
          actionId={actionId}
          actionsDisabled={markingAll}
        />

        {/* Pagination */}

        {!loading && total > 0 && (
          <div className="mt-5 border-t border-[var(--tf-border)] pt-5">

            <NotificationPagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={total}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
            />

          </div>
        )}

      </Card>

    </div>
  );
}
