import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Send } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";
import LoadingState from "../../../components/ui/LoadingState";

import { getTeams } from "../../../services/teamService";
import projectService from "../../../services/projectService";
import taskService from "../../../services/taskService";

import managerNotificationService from "../../services/managerNotificationService";

import ManagerNotificationStats from "../../components/notifications/ManagerNotificationStats";
import ManagerNotificationForm from "../../components/notifications/ManagerNotificationForm";
import ManagerNotificationFilters from "../../components/notifications/ManagerNotificationFilters";
import ManagerNotificationTable from "../../components/notifications/ManagerNotificationTable";
import ManagerNotificationDetails from "../../components/notifications/ManagerNotificationDetails";

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
  search: "",
  notification_type: "",
};

const getItems = (response) => {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.items)) return response.items;

  if (Array.isArray(response?.data)) return response.data;

  return [];
};

const getErrorMessage = (error, fallback) => {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return error?.message || fallback;
};

export default function ManagerNotifications() {
  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);

  const [notifications, setNotifications] = useState([]);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);

  const [initialLoading, setInitialLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [referenceError, setReferenceError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [selectedNotification, setSelectedNotification] = useState(null);

  // --------------------------------------------------
  // REFERENCE DATA
  // --------------------------------------------------

  const loadReferenceData = useCallback(async () => {
    const requests = [
      getTeams({ is_active: true, skip: 0, limit: 100 }),
      projectService.getProjects({ skip: 0, limit: 100 }),
      taskService.getTasks({ skip: 0, limit: 100 }),
    ];

    const results = await Promise.allSettled(requests);

    const errors = [];

    if (results[0].status === "fulfilled") {
      setTeams(getItems(results[0].value));
    } else {
      errors.push("Teams");
    }

    if (results[1].status === "fulfilled") {
      setProjects(getItems(results[1].value));
    } else {
      errors.push("Projects");
    }

    if (results[2].status === "fulfilled") {
      setTasks(getItems(results[2].value));
    } else {
      errors.push("Tasks");
    }

    setReferenceError(
      errors.length
        ? `Unable to load: ${errors.join(", ")}.`
        : ""
    );
  }, []);

  // --------------------------------------------------
  // SENT NOTIFICATIONS
  // --------------------------------------------------

  const fetchSentNotifications = useCallback(async (pageNumber) => {
    return managerNotificationService.getSentNotifications({
      skip: (pageNumber - 1) * PAGE_SIZE,
      limit: PAGE_SIZE,
    });
  }, []);

  const loadSentNotifications = useCallback(async (pageNumber = page) => {
    try {
      setError("");

      const response = await fetchSentNotifications(pageNumber);

      const items = getItems(response);
      const responseTotal = Number(response?.total ?? items.length);

      setNotifications(items);
      setTotal(responseTotal);

      return {
        items,
        total: responseTotal,
      };
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load sent notifications.")
      );

      setNotifications([]);
      setTotal(0);

      return null;
    }
  }, [page, fetchSentNotifications]);

  // --------------------------------------------------
  // INITIAL DATA LOADING
  // --------------------------------------------------

  // Load reference data independently.
  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  // Load sent notifications independently.
  useEffect(() => {
    let active = true;

    const load = async () => {
      setTableLoading(true);

      try {
        const response = await fetchSentNotifications(page);

        if (!active) return;

        const items = getItems(response);

        setNotifications(items);
        setTotal(Number(response?.total ?? items.length));
        setError("");
      } catch (err) {
        if (!active) return;

        setError(
          getErrorMessage(
            err,
            "Unable to load sent notifications."
          )
        );
      } finally {
        if (active) {
          setInitialLoading(false);
          setTableLoading(false);
        }
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [page, fetchSentNotifications]);

  // --------------------------------------------------
  // REFRESH
  // --------------------------------------------------

  const handleRefresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    setActionMessage("");

    try {
      await Promise.allSettled([
        loadReferenceData(),
        loadSentNotifications(page),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  // --------------------------------------------------
  // RECIPIENT LOOKUP
  // --------------------------------------------------

  const recipientLookup = useMemo(() => {
    const lookup = new Map();

    teams.forEach((team) => {
      const leaderId = team.team_leader_id;

      if (leaderId) {
        lookup.set(String(leaderId), {
          name: team.team_leader_name || "Team Leader",
          role: "Team Leader",
        });
      }

      (team.members || []).forEach((member) => {
        const id = member.id || member._id;

        if (id) {
          lookup.set(String(id), {
            name: member.name || member.full_name || "Member",
            role: "Member",
          });
        }
      });
    });

    return lookup;
  }, [teams]);

  const enrichedNotifications = useMemo(() => {
    return notifications.map((notification) => {
      const recipient = recipientLookup.get(
        String(notification.recipient_id)
      );

      return {
        ...notification,
        recipient_name: recipient?.name || "Unknown recipient",
        recipient_role: recipient?.role || "Recipient",
      };
    });
  }, [notifications, recipientLookup]);

  // --------------------------------------------------
  // FILTERS
  // --------------------------------------------------

  const filteredNotifications = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    return enrichedNotifications.filter((notification) => {
      const matchesType =
        !filters.notification_type ||
        notification.notification_type === filters.notification_type;

      const searchableValues = [
        notification.title,
        notification.message,
        notification.recipient_name,
      ];

      const matchesSearch =
        !search ||
        searchableValues.some((value) =>
          String(value || "").toLowerCase().includes(search)
        );

      return matchesType && matchesSearch;
    });
  }, [enrichedNotifications, filters]);

  const handleFilterChange = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  // --------------------------------------------------
  // SEND NOTIFICATION
  // --------------------------------------------------

  const handleSend = async (payload) => {
    setSending(true);
    setError("");
    setActionMessage("");

    try {
      const response =
        await managerNotificationService.sendNotification(payload);

      setActionMessage(
        response?.message || "Notification sent successfully."
      );

      setPage(1);

      const refreshed = await fetchSentNotifications(1);
      const refreshedItems = getItems(refreshed);

      setNotifications(refreshedItems);
      setTotal(Number(refreshed?.total ?? refreshedItems.length));

      return response;
    } finally {
      setSending(false);
    }
  };

  // --------------------------------------------------
  // DELETE NOTIFICATION
  // --------------------------------------------------

  const handleDelete = async (notification) => {
    const notificationId = notification.id || notification._id;

    if (!notificationId) {
      setError("Notification ID is missing.");
      return;
    }

    const confirmed = window.confirm(
      `Delete the sent notification "${notification.title}"?`
    );

    if (!confirmed) return;

    setDeletingId(notificationId);
    setError("");
    setActionMessage("");

    try {
      await managerNotificationService.deleteSentNotification(
        notificationId
      );

      setActionMessage("Sent notification deleted successfully.");

      if (
        (selectedNotification?.id || selectedNotification?._id) ===
        notificationId
      ) {
        setSelectedNotification(null);
      }

      const response = await fetchSentNotifications(page);

      const items = getItems(response);
      const responseTotal = Number(response?.total ?? items.length);

      if (items.length === 0 && page > 1) {
        // The page effect reloads the previous page automatically.
        setPage((previous) => previous - 1);
      } else {
        setNotifications(items);
        setTotal(responseTotal);
      }
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to delete this notification.")
      );
    } finally {
      setDeletingId(null);
    }
  };

  // --------------------------------------------------
  // STATS AND PAGINATION
  // --------------------------------------------------

  const uniqueRecipients = useMemo(
    () => new Set(notifications.map((item) => item.recipient_id)).size,
    [notifications]
  );

  const announcementCount = useMemo(
    () =>
      notifications.filter(
        (item) => item.notification_type === "announcement"
      ).length,
    [notifications]
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  if (initialLoading) {
    return <LoadingState message="Loading manager notifications..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Communicate project updates, task information, and announcements to your teams."
        icon={Send}
        actions={
          <Button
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
        }
      />

      {actionMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-green-500/20 bg-green-500/5 px-4 py-3 text-sm text-green-600">
          <span>{actionMessage}</span>

          <button
            type="button"
            onClick={() => setActionMessage("")}
            className="font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {referenceError && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-amber-600">
          {referenceError}
        </div>
      )}

      <ManagerNotificationStats
        totalSent={total}
        totalRecipients={uniqueRecipients}
        announcements={announcementCount}
        loading={refreshing}
      />

      <ManagerNotificationForm
        teams={teams}
        projects={projects}
        tasks={tasks}
        onSend={handleSend}
        sending={sending}
      />

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[var(--tf-text)]">
            Sent Notifications
          </h2>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Review messages sent to your Team Leaders and members.
          </p>
        </div>

        <ManagerNotificationFilters
          values={filters}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-500">
            {error}
          </div>
        )}

        <ManagerNotificationTable
          data={filteredNotifications}
          loading={tableLoading || refreshing}
          error=""
          onView={setSelectedNotification}
          onDelete={handleDelete}
          deletingId={deletingId}
        />

        {totalPages > 1 && (
          <div className="flex items-center justify-between text-sm text-[var(--tf-muted)]">
            <span>
              Page {page} of {totalPages} · {total} notifications
            </span>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || tableLoading || refreshing}
                onClick={() =>
                  setPage((previous) => Math.max(1, previous - 1))
                }
              >
                Previous
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={
                  page >= totalPages || tableLoading || refreshing
                }
                onClick={() =>
                  setPage((previous) =>
                    Math.min(totalPages, previous + 1)
                  )
                }
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </section>

      {selectedNotification && (
        <ManagerNotificationDetails
          notification={selectedNotification}
          onClose={() => setSelectedNotification(null)}
        />
      )}
    </div>
  );
}