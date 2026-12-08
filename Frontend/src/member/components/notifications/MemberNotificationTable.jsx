
import {
  Bell,
  Check,
  Eye,
  Trash2,
} from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import DataTable from "../../../components/ui/DataTable/DataTable";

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

export default function MemberNotificationTable({
  notifications = [],
  loading = false,
  error = "",
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 20,
  onPageChange,
  onRetry,
  onView,
  onMarkAsRead,
  onDelete,
  deletingId = null,
  markingId = null,
}) {
  const columns = [
    {
      key: "notification",
      header: "Notification",
      className: "min-w-[260px]",
      render: (_, row) => {
        const isRead = Boolean(row.is_read ?? row.read);

        return (
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 rounded-lg p-2 ${
                isRead
                  ? "bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]"
                  : "bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]"
              }`}
            >
              <Bell size={17} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p
                  className={`text-sm ${
                    isRead
                      ? "font-medium text-[var(--tf-text)]"
                      : "font-bold text-[var(--tf-text)]"
                  }`}
                >
                  {row.title || "Notification"}
                </p>

                {!isRead && (
                  <span className="h-2 w-2 rounded-full bg-[var(--tf-primary)]" />
                )}
              </div>

              <p className="mt-1 max-w-md whitespace-normal text-xs leading-5 text-[var(--tf-muted)]">
                {row.message || "No message available."}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "notification_type",
      header: "Type",
      render: (value) => (
        <Badge variant={getTypeVariant(value)}>
          {String(value || "General").replaceAll("_", " ")}
        </Badge>
      ),
    },
    {
      key: "read_status",
      header: "Status",
      render: (_, row) => {
        const isRead = Boolean(row.is_read ?? row.read);

        return (
          <Badge variant={isRead ? "success" : "warning"}>
            {isRead ? "Read" : "Unread"}
          </Badge>
        );
      },
    },
    {
      key: "created_at",
      header: "Received",
      render: (value) => (
        <span className="text-xs text-[var(--tf-muted)]">
          {formatDate(value)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (_, row) => {
        const id = row.id || row._id;
        const isRead = Boolean(row.is_read ?? row.read);

        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onView?.(row)}
              title="View notification"
              aria-label="View notification"
            >
              <Eye size={16} />
            </Button>

            {!isRead && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onMarkAsRead?.(id)}
                disabled={markingId === id}
                loading={markingId === id}
                title="Mark as read"
                aria-label="Mark as read"
              >
                <Check size={16} />
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete?.(id)}
              disabled={deletingId === id}
              loading={deletingId === id}
              className="text-[var(--tf-danger)] hover:bg-[var(--tf-danger)]/10"
              title="Delete notification"
              aria-label="Delete notification"
            >
              <Trash2 size={16} />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={notifications}
      loading={loading}
      error={error}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      totalItems={totalItems}
      onPageChange={onPageChange}
      onRetry={onRetry}
      getRowId={(row, index) => row.id || row._id || index}
      emptyTitle="No notifications found"
      emptyDescription="You don't have any notifications matching these filters."
      skeletonRows={5}
      minWidth="850px"
    />
  );
}
