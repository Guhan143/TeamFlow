import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, Send, Inbox, RefreshCw, CheckCheck } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";
import LoadingState from "../../../components/ui/LoadingState";

import TLNotificationStats from "../../components/notifications/TLNotificationStats";
import TLNotificationFilters from "../../components/notifications/TLNotificationFilters";
import TLNotificationForm from "../../components/notifications/TLNotificationForm";
import TLNotificationTable from "../../components/notifications/TLNotificationTable";
import TLNotificationDetails from "../../components/notifications/TLNotificationDetails";

import teamLeaderNotificationService from "../../services/teamLeaderNotificationService";

const PAGE_SIZE = 10;

export default function TLNotifications() {
  // =========================================
  // TAB AND MODAL STATE
  // =========================================

  const [activeTab, setActiveTab] = useState("inbox");
  const [showCompose, setShowCompose] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);

  // =========================================
  // DATA STATE
  // =========================================

  const [notifications, setNotifications] = useState([]);
  const [sentNotifications, setSentNotifications] = useState([]);

  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);

  // =========================================
  // COUNT STATE
  // =========================================

  const [total, setTotal] = useState(0);
  const [allInboxTotal, setAllInboxTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sentTotal, setSentTotal] = useState(0);

  // =========================================
  // FILTER AND PAGINATION STATE
  // =========================================

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  // =========================================
  // LOADING AND ERROR STATE
  // =========================================

  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);

  const [composerLoading, setComposerLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [markingId, setMarkingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [composerError, setComposerError] = useState("");

  // =========================================
  // LOAD COMPOSER DATA
  // =========================================

  const loadComposerData = useCallback(async () => {
    setComposerLoading(true);
    setComposerError("");

    try {
      const response = await teamLeaderNotificationService.getComposerData();

      setTeams(Array.isArray(response.teams) ? response.teams : []);
      setProjects(Array.isArray(response.projects) ? response.projects : []);
      setTasks(Array.isArray(response.tasks) ? response.tasks : []);
    } catch (err) {
      console.error("Composer data loading failed:", err);

      setComposerError(
        err?.response?.data?.detail || "Unable to load teams and recipients.",
      );
    } finally {
      setComposerLoading(false);
    }
  }, []);

  // =========================================
  // LOAD INBOX OR SENT NOTIFICATIONS
  // =========================================

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const skip = (page - 1) * PAGE_SIZE;

      if (activeTab === "inbox") {
        const response = await teamLeaderNotificationService.getReceived({
          skip,
          limit: PAGE_SIZE,
          unread_only: filter === "unread",
        });

        setNotifications(response.items || []);
        setTotal(response.total || 0);
        setUnreadCount(response.unread_count || 0);

        // When showing unread messages, fetch the unfiltered
        // total separately so the KPI counts remain accurate.
        if (filter === "unread") {
          const allResponse = await teamLeaderNotificationService.getReceived({
            skip: 0,
            limit: 1,
            unread_only: false,
          });

          setAllInboxTotal(allResponse.total || 0);
        } else {
          setAllInboxTotal(response.total || 0);
        }
      } else {
        const response = await teamLeaderNotificationService.getSent({
          skip,
          limit: PAGE_SIZE,
        });

        setSentNotifications(response.items || []);
        setSentTotal(response.total || 0);
      }
    } catch (err) {
      console.error("Notification loading failed:", err);

      setError(err?.response?.data?.detail || "Unable to load notifications.");
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  }, [activeTab, page, filter]);

  // =========================================
  // INITIAL DATA LOADING
  // =========================================

  useEffect(() => {
    loadComposerData();
  }, [loadComposerData]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // =========================================
  // SEND NOTIFICATION
  // =========================================

  const handleSend = async (payload) => {
    setSending(true);
    setError("");

    try {
      await teamLeaderNotificationService.send(payload);

      setShowCompose(false);
      setSelectedNotification(null);
      setActiveTab("sent");
      setPage(1);
      setSearch("");
      setFilter("all");
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to send notification.");

      // Let the form know that sending failed.
      // This prevents it from resetting its fields.
      throw err;
    } finally {
      setSending(false);
    }
  };

  // =========================================
  // VIEW NOTIFICATION DETAILS
  // =========================================

  const handleView = (notification) => {
    setSelectedNotification(notification);
  };

  const handleCloseDetails = () => {
    setSelectedNotification(null);
  };

  // =========================================
  // MARK ONE NOTIFICATION AS READ
  // =========================================

  const handleMarkRead = async (id) => {
    if (!id) return;

    setMarkingId(id);
    setError("");

    try {
      const updatedNotification =
        await teamLeaderNotificationService.markAsRead(id);

      // Update the currently opened details modal immediately.
      setSelectedNotification((current) =>
        current?.id === id
          ? {
              ...current,
              ...updatedNotification,
              is_read: true,
            }
          : current,
      );

      await loadNotifications();
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to update notification.");
    } finally {
      setMarkingId(null);
    }
  };

  // =========================================
  // DELETE NOTIFICATION
  // =========================================

  const handleDelete = async (id) => {
    if (!id) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?",
    );

    if (!confirmed) return;

    setDeletingId(id);
    setError("");

    try {
      if (activeTab === "inbox") {
        await teamLeaderNotificationService.deleteReceived(id);
      } else {
        await teamLeaderNotificationService.deleteSent(id);
      }

      if (selectedNotification?.id === id) {
        setSelectedNotification(null);
      }

      await loadNotifications();
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to delete notification.");
    } finally {
      setDeletingId(null);
    }
  };

  // =========================================
  // MARK ALL AS READ
  // =========================================

  const handleMarkAllRead = async () => {
    if (!unreadCount) return;

    setError("");

    try {
      await teamLeaderNotificationService.markAllAsRead();

      setSelectedNotification((current) =>
        current && !current.is_read ? { ...current, is_read: true } : current,
      );

      await loadNotifications();
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Unable to mark notifications as read.",
      );
    }
  };

  // =========================================
  // CURRENT TAB DATA
  // =========================================

  const currentItems =
    activeTab === "inbox" ? notifications : sentNotifications;

  // Search and Read filtering currently operate
  // on the notifications loaded for the current page.
  const visibleItems = useMemo(() => {
    let result = currentItems;

    if (activeTab === "inbox" && filter === "read") {
      result = result.filter((item) => item.is_read);
    }

    const normalizedSearch = search.trim().toLowerCase();

    if (normalizedSearch) {
      result = result.filter((item) =>
        `${item.title || ""} ${item.message || ""} ${
          item.notification_type || ""
        }`
          .toLowerCase()
          .includes(normalizedSearch),
      );
    }

    return result;
  }, [currentItems, search, filter, activeTab]);

  // =========================================
  // STATISTICS
  // =========================================

  const readCount = Math.max(allInboxTotal - unreadCount, 0);

  const currentTotal = activeTab === "inbox" ? total : sentTotal;

  const totalPages = Math.max(1, Math.ceil(currentTotal / PAGE_SIZE));

  // =========================================
  // INITIAL LOADING
  // =========================================

  if (initialLoading) {
    return (
      <LoadingState message="Loading Team Leader notifications..." fullPage />
    );
  }

  // =========================================
  // PAGE UI
  // =========================================

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <PageHeader
        title="Notifications"
        description="Manage messages, team updates, and project communication."
        icon={Bell}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                loadNotifications();

                if (showCompose) {
                  loadComposerData();
                }
              }}
              disabled={loading}
            >
              <RefreshCw size={15} className="mr-2" />
              Refresh
            </Button>

            <Button
              onClick={() => {
                setShowCompose((value) => !value);

                if (!showCompose) {
                  loadComposerData();
                }
              }}
            >
              <Send size={15} className="mr-2" />
              Compose Message
            </Button>
          </div>
        }
      />

      {/* STATISTICS */}
      <TLNotificationStats
        total={allInboxTotal}
        unread={unreadCount}
        read={readCount}
        sent={sentTotal}
      />

      {/* COMPOSE FORM */}
      {showCompose && (
        <div className="space-y-3">
          {composerError && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-500">
              {composerError}
            </div>
          )}

          {composerLoading ? (
            <LoadingState message="Loading recipients..." />
          ) : (
            <TLNotificationForm
              teams={teams}
              projects={projects}
              tasks={tasks}
              onSend={handleSend}
              sending={sending}
            />
          )}
        </div>
      )}

      {/* INBOX / SENT TABS */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--tf-border)] pb-3">
        <Button
          variant={activeTab === "inbox" ? "primary" : "outline"}
          onClick={() => {
            setActiveTab("inbox");
            setPage(1);
            setSearch("");
            setFilter("all");
            setError("");
            setSelectedNotification(null);
          }}
        >
          <Inbox size={15} className="mr-2" />
          Inbox
        </Button>

        <Button
          variant={activeTab === "sent" ? "primary" : "outline"}
          onClick={() => {
            setActiveTab("sent");
            setPage(1);
            setSearch("");
            setError("");
            setSelectedNotification(null);
          }}
        >
          <Send size={15} className="mr-2" />
          Sent Messages
        </Button>

        {activeTab === "inbox" && unreadCount > 0 && (
          <div className="ml-auto">
            <Button variant="outline" onClick={handleMarkAllRead}>
              <CheckCheck size={15} className="mr-2" />
              Mark All as Read
            </Button>
          </div>
        )}
      </div>

      {/* INBOX FILTERS */}
      {activeTab === "inbox" && (
        <TLNotificationFilters
          search={search}
          filter={filter}
          onSearchChange={(value) => {
            setSearch(value);
          }}
          onFilterChange={(value) => {
            setFilter(value);
            setPage(1);
          }}
          onReset={() => {
            setSearch("");
            setFilter("all");
            setPage(1);
          }}
        />
      )}

      {/* NOTIFICATION ERROR */}
      {/* DataTable displays this error, so no duplicate error card here. */}

      {/* NOTIFICATION TABLE */}
      <TLNotificationTable
        notifications={visibleItems}
        loading={loading}
        error={error}
        isSent={activeTab === "sent"}
        currentPage={page}
        totalPages={totalPages}
        totalItems={currentTotal}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        onRetry={loadNotifications}
        onView={handleView}
        onMarkAsRead={handleMarkRead}
        onDelete={handleDelete}
        deletingId={deletingId}
        markingId={markingId}
      />

      {/* NOTIFICATION DETAILS MODAL */}
      <TLNotificationDetails
        notification={selectedNotification}
        isSent={activeTab === "sent"}
        onClose={handleCloseDetails}
        onMarkAsRead={handleMarkRead}
        marking={markingId === selectedNotification?.id}
      />
    </div>
  );
}
