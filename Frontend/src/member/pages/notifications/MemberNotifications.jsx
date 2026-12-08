
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  BellRing,
  CheckCheck,
  Inbox,
  RefreshCw,
} from "lucide-react";

import SectionHeader from "../../../components/ui/SectionHeader";
import KpiCard from "../../../components/ui/KpiCard";
import Button from "../../../components/ui/Button";
import LoadingState from "../../../components/ui/LoadingState";

import MemberNotificationFilters from "../../components/notifications/MemberNotificationFilters";
import MemberNotificationTable from "../../components/notifications/MemberNotificationTable";
import MemberNotificationDetails from "../../components/notifications/MemberNotificationDetails";

import memberNotificationService from "../../services/memberNotificationService";

const PAGE_SIZE = 20;

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function getNotificationItems(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.notifications)) return response.notifications;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.items)) return response.data.items;

  return [];
}

function getTotal(response, items) {
  const value =
    response?.total ??
    response?.total_items ??
    response?.count ??
    response?.data?.total;

  return Number.isFinite(Number(value))
    ? Number(value)
    : items.length;
}

function getUnreadCount(response) {
  const value =
    response?.unread_count ??
    response?.unreadCount ??
    response?.count ??
    response?.total ??
    response?.data?.unread_count ??
    0;

  return Number(value) || 0;
}

export default function MemberNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  const [filters, setFilters] = useState({
    search: "",
    read_status: "",
    notification_type: "",
  });

  const [selectedNotification, setSelectedNotification] = useState(null);

  const [markingId, setMarkingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [detailMarking, setDetailMarking] = useState(false);

  const loadNotifications = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const skip = (currentPage - 1) * PAGE_SIZE;

      const [listResponse, unreadResponse] = await Promise.all([
        memberNotificationService.getNotifications({
          skip,
          limit: PAGE_SIZE,
          unread_only: filters.read_status === "unread",
        }),
        memberNotificationService.getUnreadCount(),
      ]);

      const items = getNotificationItems(listResponse);

      setNotifications(items);
      setTotalItems(getTotal(listResponse, items));
      setUnreadCount(getUnreadCount(unreadResponse));
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load notifications.")
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentPage, filters.read_status]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleFilterChange = useCallback((key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setCurrentPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({
      search: "",
      read_status: "",
      notification_type: "",
    });

    setCurrentPage(1);
  }, []);

  // Search, type, and read filters are applied to the fetched page.
  const filteredNotifications = useMemo(() => {
    return notifications.filter((notification) => {
      const search = filters.search.trim().toLowerCase();

      const matchesSearch =
        !search ||
        String(notification.title || "").toLowerCase().includes(search) ||
        String(notification.message || "").toLowerCase().includes(search) ||
        String(notification.notification_type || "").toLowerCase().includes(search);

      const isRead = Boolean(
        notification.is_read ?? notification.read
      );

      const matchesRead =
        !filters.read_status ||
        (filters.read_status === "read" && isRead) ||
        (filters.read_status === "unread" && !isRead);

      const type = String(
        notification.notification_type || ""
      ).toLowerCase();

      const matchesType =
        !filters.notification_type ||
        type === filters.notification_type.toLowerCase();

      return matchesSearch && matchesRead && matchesType;
    });
  }, [notifications, filters]);

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / PAGE_SIZE)
  );

  const handleMarkAsRead = async (notificationId) => {
    if (!notificationId) return;

    try {
      setMarkingId(notificationId);

      await memberNotificationService.markAsRead(notificationId);

      setSelectedNotification((previous) => {
        if (!previous) return previous;

        const selectedId = previous.id || previous._id;

        return selectedId === notificationId
          ? { ...previous, is_read: true, read: true }
          : previous;
      });

      await loadNotifications(true);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to mark notification as read.")
      );
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      setMarkingAll(true);
      setError("");

      await memberNotificationService.markAllAsRead();

      setSelectedNotification((previous) =>
        previous
          ? { ...previous, is_read: true, read: true }
          : previous
      );

      await loadNotifications(true);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to mark all notifications as read.")
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (notificationId) => {
    if (!notificationId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(notificationId);
      setError("");

      await memberNotificationService.deleteNotification(notificationId);

      setSelectedNotification((previous) => {
        if (!previous) return previous;

        const selectedId = previous.id || previous._id;

        return selectedId === notificationId ? null : previous;
      });

      await loadNotifications(true);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to delete notification.")
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleView = async (notification) => {
    setSelectedNotification(notification);

    const isRead = Boolean(
      notification.is_read ?? notification.read
    );

    if (!isRead) {
      await handleMarkAsRead(notification.id || notification._id);
    }
  };

  const handleDetailMarkAsRead = async () => {
    const id =
      selectedNotification?.id ||
      selectedNotification?._id;

    if (!id) return;

    try {
      setDetailMarking(true);
      await handleMarkAsRead(id);
    } finally {
      setDetailMarking(false);
    }
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="My Notifications"
        description="Stay updated with your tasks, projects, and team activities."
        icon={Bell}
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadNotifications(true)}
            loading={refreshing}
            disabled={refreshing}
          >
            <RefreshCw size={15} />
            Refresh
          </Button>
        }
      />

      {/* Notification statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          title="Total Notifications"
          value={totalItems}
          description="Notifications in the current result set"
          icon={Inbox}
          iconColor="primary"
        />

        <KpiCard
          title="Unread Notifications"
          value={unreadCount}
          description="Notifications waiting for your attention"
          icon={BellRing}
          iconColor="warning"
        />

        <KpiCard
          title="Read Notifications"
          value={Math.max(0, totalItems - unreadCount)}
          description="Notifications already read"
          icon={CheckCheck}
          iconColor="success"
        />
      </div>

      {/* Filters */}
      <MemberNotificationFilters
        values={filters}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
        onMarkAllAsRead={handleMarkAllAsRead}
        unreadCount={unreadCount}
        markingAll={markingAll}
      />

      {/* Notification table */}
      {loading ? (
        <LoadingState message="Loading your notifications..." />
      ) : (
        <MemberNotificationTable
          notifications={filteredNotifications}
          loading={false}
          error={error}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={PAGE_SIZE}
          onPageChange={handlePageChange}
          onRetry={() => loadNotifications(true)}
          onView={handleView}
          onMarkAsRead={handleMarkAsRead}
          onDelete={handleDelete}
          markingId={markingId}
          deletingId={deletingId}
        />
      )}

      {/* Notification details */}
      <MemberNotificationDetails
        notification={selectedNotification}
        open={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        onMarkAsRead={handleDetailMarkAsRead}
        markingAsRead={detailMarking}
      />
    </div>
  );
}
