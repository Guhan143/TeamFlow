
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Bell,
  RefreshCw,
  Search,
  Eye,
  Users,
  Send,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Megaphone,
} from "lucide-react";

import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import LoadingState from "../../components/ui/LoadingState";

import AdminNotificationForm from "../../components/notifications/NotificationForm";
import AdminNotificationDetails from "../../components/notifications/AdminNotificationDetails";

import { getTeams } from "../../services/teamService";
import { usersService } from "../../services/usersService";
import notificationService from "../../services/notificationService";

const PAGE_SIZE = 10;
const USER_BATCH_SIZE = 100;

const ROLE_LABELS = {
  admin: "Admin",
  team_manager: "Team Manager",
  team_leader: "Team Leader",
  member: "Member",
};

const TYPE_LABELS = {
  announcement: "Announcement",
  project: "Project Update",
  task: "Task Update",
  reminder: "Reminder",
  general: "General",
};

const getItems = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.users)) return response.users;
  if (Array.isArray(response?.teams)) return response.teams;
  if (Array.isArray(response?.data)) return response.data;

  return [];
};

const getId = (item) =>
  String(item?.id || item?._id || "");

const getDisplayName = (item) =>
  item?.recipient_name ||
  item?.name ||
  item?.full_name ||
  item?.email ||
  "Unknown User";

const formatDate = (value) => {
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
};

const getNotificationTypeLabel = (type) =>
  TYPE_LABELS[type] || type || "General";

const getTypeBadgeVariant = (type) => {
  switch (type) {
    case "announcement":
      return "info";
    case "project":
      return "success";
    case "task":
      return "warning";
    case "reminder":
      return "danger";
    default:
      return "default";
  }
};

function StatCard({ label, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--tf-muted)]">{label}</p>

          <p className="mt-2 text-2xl font-semibold text-[var(--tf-text)]">
            {value}
          </p>

          {description && (
            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              {description}
            </p>
          )}
        </div>

        <div className="rounded-xl bg-primary/10 p-3 text-primary">
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function NotificationDetails({ notification, onClose }) {
  if (!notification) return null;

  const recipientRole =
    ROLE_LABELS[notification.recipient_role] ||
    notification.recipient_role ||
    "User";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-details-title"
        className="w-full max-w-xl rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-6 shadow-xl"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/10 p-3 text-primary">
              <Bell size={20} />
            </div>

            <div>
              <h2
                id="notification-details-title"
                className="text-lg font-semibold text-[var(--tf-text)]"
              >
                Notification Details
              </h2>

              <p className="text-sm text-[var(--tf-muted)]">
                View the sent notification information.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--tf-muted)]">
              Title
            </p>

            <p className="mt-1 font-semibold text-[var(--tf-text)]">
              {notification.title || "Untitled notification"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--tf-muted)]">
              Message
            </p>

            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[var(--tf-text)]">
              {notification.message || "No message"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--tf-muted)]">
                Recipient
              </p>

              <p className="mt-1 text-sm font-medium text-[var(--tf-text)]">
                {getDisplayName(notification)}
              </p>

              <p className="text-xs text-[var(--tf-muted)]">
                {recipientRole}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--tf-muted)]">
                Notification Type
              </p>

              <div className="mt-2">
                <Badge
                  variant={getTypeBadgeVariant(
                    notification.notification_type
                  )}
                >
                  {getNotificationTypeLabel(
                    notification.notification_type
                  )}
                </Badge>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--tf-muted)]">
                Sent Date
              </p>

              <p className="mt-1 text-sm text-[var(--tf-text)]">
                {formatDate(
                  notification.created_at || notification.sent_at
                )}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--tf-muted)]">
                Read Status
              </p>

              <div className="mt-2">
                <Badge
                  variant={
                    notification.is_read ? "success" : "warning"
                  }
                >
                  {notification.is_read ? "Read" : "Unread"}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-[var(--tf-border)] pt-4">
          <Button type="button" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function NotificationPage() {
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [sendMessage, setSendMessage] = useState("");
  const [sendError, setSendError] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedNotification, setSelectedNotification] =
    useState(null);

  // -----------------------------------------
  // LOAD USERS
  // -----------------------------------------

  const loadAllActiveUsers = useCallback(async () => {
    const allUsers = [];
    let skip = 0;
    let total = null;

    // Fetch pages so recipient selection is not limited to
    // the first 100 active users.
    for (let page = 0; page < 50; page += 1) {
      const response = await usersService.getUsers({
        is_active: true,
        skip,
        limit: USER_BATCH_SIZE,
      });

      const items = getItems(response);

      allUsers.push(...items);

      if (typeof response?.total === "number") {
        total = response.total;
      }

      if (
        items.length < USER_BATCH_SIZE ||
        (total !== null && allUsers.length >= total)
      ) {
        break;
      }

      skip += USER_BATCH_SIZE;
    }

    // Remove duplicate user records by ID.
    const uniqueUsers = new Map();

    allUsers.forEach((user) => {
      const id = getId(user);
      if (id) uniqueUsers.set(id, user);
    });

    return [...uniqueUsers.values()];
  }, []);

  // -----------------------------------------
  // LOAD REFERENCE DATA
  // -----------------------------------------

  const loadReferenceData = useCallback(async () => {
    setLoadError("");

    try {
      const [usersResult, teamsResult] = await Promise.all([
        loadAllActiveUsers(),
        getTeams({
          is_active: true,
          skip: 0,
          limit: 100,
        }),
      ]);

      setUsers(usersResult);

      setTeams(
        getItems(teamsResult).filter(
          (team) => team.is_active !== false
        )
      );
    } catch (error) {
      console.error("Failed to load notification data:", error);

      setLoadError(
        error?.response?.data?.detail ||
          error?.message ||
          "Unable to load users and teams."
      );
    }
  }, [loadAllActiveUsers]);

  // -----------------------------------------
  // INITIAL LOAD
  // -----------------------------------------

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      setLoading(true);

      try {
        await loadReferenceData();
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initialize();

    return () => {
      mounted = false;
    };
  }, [loadReferenceData]);

  // -----------------------------------------
  // REFRESH
  // -----------------------------------------

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await loadReferenceData();
    } finally {
      setRefreshing(false);
    }
  };

  // -----------------------------------------
  // SEND NOTIFICATIONS
  // -----------------------------------------

  const handleSend = async (payload) => {
    setSending(true);
    setSendMessage("");
    setSendError("");

    try {
      const result =
        await notificationService.sendToRecipients(payload);

      const sentAt = new Date().toISOString();

      const newNotifications = (result.items || []).map(
        (item) => ({
          ...item,
          sent_at: item.created_at || sentAt,
        })
      );

      if (newNotifications.length) {
        setNotifications((previous) => [
          ...newNotifications,
          ...previous,
        ]);

        setCurrentPage(1);
      }

      if (result.failed_count > 0) {
        setSendMessage(
          `${result.recipient_count} notifications sent successfully.`
        );

        setSendError(
          `${result.failed_count} notification request(s) failed.`
        );
      } else {
        setSendMessage(
          `${result.recipient_count} notification(s) sent successfully.`
        );
      }

      if (result.recipient_count === 0) {
        throw new Error(
          "No notifications were sent. Please check the recipients and try again."
        );
      }

      return result;
    } catch (error) {
      console.error("Notification sending failed:", error);
      throw error;
    } finally {
      setSending(false);
    }
  };

  // -----------------------------------------
  // FILTER NOTIFICATIONS
  // -----------------------------------------

  const filteredNotifications = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return notifications.filter((notification) => {
      const matchesType =
        typeFilter === "all" ||
        notification.notification_type === typeFilter;

      const matchesSearch =
        !normalizedSearch ||
        [
          notification.title,
          notification.message,
          notification.recipient_name,
          notification.recipient_role,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value)
              .toLowerCase()
              .includes(normalizedSearch)
          );

      return matchesType && matchesSearch;
    });
  }, [notifications, search, typeFilter]);

  // -----------------------------------------
  // PAGINATION
  // -----------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filteredNotifications.length / PAGE_SIZE)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedNotifications = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE;

    return filteredNotifications.slice(
      start,
      start + PAGE_SIZE
    );
  }, [filteredNotifications, safeCurrentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter]);

  // -----------------------------------------
  // STATISTICS
  // -----------------------------------------

  const stats = useMemo(() => {
    const total = notifications.length;

    const announcements = notifications.filter(
      (item) => item.notification_type === "announcement"
    ).length;

    const reminders = notifications.filter(
      (item) => item.notification_type === "reminder"
    ).length;

    const uniqueRecipients = new Set(
      notifications
        .map((item) => item.recipient_id)
        .filter(Boolean)
    ).size;

    return {
      total,
      announcements,
      reminders,
      uniqueRecipients,
    };
  }, [notifications]);

  // -----------------------------------------
  // OPEN DETAILS
  // -----------------------------------------

  const openDetails = (notification) => {
    setSelectedNotification(notification);
  };

  const closeDetails = () => {
    setSelectedNotification(null);
  };

  // -----------------------------------------
  // LOADING STATE
  // -----------------------------------------

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--tf-text)]">
            Notifications
          </h1>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Manage organization-wide announcements and updates.
          </p>
        </div>

        <LoadingState />
      </div>
    );
  }

  // -----------------------------------------
  // MAIN PAGE
  // -----------------------------------------

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
              <Bell size={21} />
            </div>

            <h1 className="text-2xl font-semibold text-[var(--tf-text)]">
              Notifications
            </h1>
          </div>

          <p className="mt-2 text-sm text-[var(--tf-muted)]">
            Send announcements and updates to users across TeamFlow.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={`mr-2 ${refreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      {/* LOAD ERROR */}

      {loadError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2 text-sm text-red-500">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* STATISTICS */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Notifications Sent"
          value={stats.total}
          icon={Send}
          description="Current page session"
        />

        <StatCard
          label="Recipients Reached"
          value={stats.uniqueRecipients}
          icon={Users}
          description="Unique recipients in this session"
        />

        <StatCard
          label="Announcements"
          value={stats.announcements}
          icon={Megaphone}
          description="Announcement notifications"
        />

        <StatCard
          label="Reminders"
          value={stats.reminders}
          icon={Bell}
          description="Reminder notifications"
        />
      </section>

      {/* SEND FORM */}

      <AdminNotificationForm
        users={users}
        teams={teams}
        onSend={handleSend}
        sending={sending}
      />

      {/* SEND FEEDBACK */}

      {sendMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-green-500/20 bg-green-500/5 p-4 text-sm text-green-600">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <span>{sendMessage}</span>
        </div>
      )}

      {sendError && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-600">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{sendError}</span>
        </div>
      )}

      {/* SENT NOTIFICATIONS */}

      <section className="overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-card)]">
        <div className="flex flex-col gap-3 border-b border-[var(--tf-border)] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--tf-text)]">
              Sent Notifications
            </h2>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              Notifications sent during this page session.
            </p>
          </div>

          <Badge variant="info">
            {filteredNotifications.length} notification(s)
          </Badge>
        </div>

        {/* FILTERS */}

        <div className="flex flex-col gap-3 border-b border-[var(--tf-border)] p-4 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search title, message or recipient..."
              className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] py-2.5 pl-10 pr-3 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-primary"
          >
            <option value="all">All Types</option>
            <option value="announcement">Announcement</option>
            <option value="project">Project Update</option>
            <option value="task">Task Update</option>
            <option value="reminder">Reminder</option>
            <option value="general">General Message</option>
          </select>
        </div>

        {/* TABLE */}

        {paginatedNotifications.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-[var(--tf-surface-secondary)]">
                  <tr>
                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--tf-muted)]">
                      Notification
                    </th>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--tf-muted)]">
                      Recipient
                    </th>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--tf-muted)]">
                      Type
                    </th>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--tf-muted)]">
                      Date
                    </th>

                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[var(--tf-muted)]">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedNotifications.map((notification, index) => (
                    <tr
                      key={
                        notification.id ||
                        notification._id ||
                        `${notification.recipient_id}-${index}`
                      }
                      className="border-t border-[var(--tf-border)] transition hover:bg-[var(--tf-surface-secondary)]"
                    >
                      <td className="max-w-[320px] px-5 py-4">
                        <p className="truncate text-sm font-medium text-[var(--tf-text)]">
                          {notification.title || "Untitled notification"}
                        </p>

                        <p className="mt-1 truncate text-xs text-[var(--tf-muted)]">
                          {notification.message || "No message"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-[var(--tf-text)]">
                          {getDisplayName(notification)}
                        </p>

                        <p className="mt-1 text-xs text-[var(--tf-muted)]">
                          {ROLE_LABELS[notification.recipient_role] ||
                            notification.recipient_role ||
                            "User"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <Badge
                          variant={getTypeBadgeVariant(
                            notification.notification_type
                          )}
                        >
                          {getNotificationTypeLabel(
                            notification.notification_type
                          )}
                        </Badge>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-[var(--tf-muted)]">
                        {formatDate(
                          notification.created_at ||
                            notification.sent_at
                        )}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openDetails(notification)}
                        >
                          <Eye size={15} className="mr-1.5" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}

            <div className="flex flex-col gap-3 border-t border-[var(--tf-border)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[var(--tf-muted)]">
                Showing{" "}
                {(safeCurrentPage - 1) * PAGE_SIZE + 1}–{" "}
                {Math.min(
                  safeCurrentPage * PAGE_SIZE,
                  filteredNotifications.length
                )}{" "}
                of {filteredNotifications.length}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={safeCurrentPage <= 1}
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                >
                  <ChevronLeft size={16} />
                  Previous
                </Button>

                <span className="px-2 text-sm text-[var(--tf-text)]">
                  {safeCurrentPage} / {totalPages}
                </span>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={safeCurrentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                >
                  Next
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
            <div className="rounded-2xl bg-[var(--tf-surface-secondary)] p-4 text-[var(--tf-muted)]">
              <Bell size={28} />
            </div>

            <h3 className="mt-4 font-semibold text-[var(--tf-text)]">
              {notifications.length
                ? "No matching notifications"
                : "No notifications sent yet"}
            </h3>

            <p className="mt-1 max-w-sm text-sm text-[var(--tf-muted)]">
              {notifications.length
                ? "Try changing your search or notification type filter."
                : "Use the notification form above to send your first announcement."}
            </p>

            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setTypeFilter("all");
                }}
                className="mt-4 text-sm font-medium text-primary hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </section>

      {/* DETAILS MODAL */}

     <AdminNotificationDetails
  notification={selectedNotification}
  onClose={() => setSelectedNotification(null)}
/>
    </div>
  );
}
