
import { Eye, Trash2 } from "lucide-react";

import DataTable from "../../../components/ui/DataTable/DataTable";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";

const typeVariants = {
  announcement: "info",
  project: "success",
  task: "warning",
  reminder: "warning",
  general: "neutral",
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

export default function ManagerNotificationTable({
  data = [],
  loading = false,
  error = "",
  onView,
  onDelete,
  deletingId = null,
}) {
  const columns = [
    {
      key: "title",
      header: "Notification",
      className: "min-w-[220px]",
      render: (value, row) => (
        <div className="max-w-[280px]">
          <p className="truncate font-medium text-[var(--tf-text)]">
            {value}
          </p>
          <p className="mt-1 line-clamp-2 text-xs text-[var(--tf-muted)]">
            {row.message}
          </p>
        </div>
      ),
    },
    {
      key: "notification_type",
      header: "Type",
      render: (value) => (
        <Badge variant={typeVariants[value] || "neutral"}>
          {String(value || "general").replaceAll("_", " ")}
        </Badge>
      ),
    },
    {
      key: "recipient_name",
      header: "Recipient",
      render: (value, row) => (
        <div>
          <p className="font-medium text-[var(--tf-text)]">
            {value || "Unknown recipient"}
          </p>
          <p className="mt-1 text-xs text-[var(--tf-muted)]">
            {row.recipient_role || "Recipient"}
          </p>
        </div>
      ),
    },
    {
      key: "is_read",
      header: "Read Status",
      render: (value) => (
        <Badge variant={value ? "success" : "warning"}>
          {value ? "Read" : "Unread"}
        </Badge>
      ),
    },
    {
      key: "created_at",
      header: "Sent On",
      render: (value) => (
        <span className="whitespace-nowrap text-sm text-[var(--tf-muted)]">
          {formatDate(value)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (_, row) => (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onView?.(row)}
            title="View notification"
          >
            <Eye size={15} />
          </Button>

          <Button
            size="sm"
            variant="danger"
            disabled={deletingId === row.id}
            loading={deletingId === row.id}
            onClick={() => onDelete?.(row)}
            title="Delete sent notification"
          >
            <Trash2 size={15} />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={data}
      loading={loading}
      error={error}
      minWidth="950px"
      skeletonRows={5}
      emptyTitle="No sent notifications"
      emptyDescription="Notifications you send to your teams will appear here."
      getRowId={(row, index) => row.id || row._id || index}
    />
  );
}
