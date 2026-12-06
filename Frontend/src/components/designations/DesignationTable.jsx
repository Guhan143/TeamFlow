
import {
  Eye,
  Pencil,
  Power,
} from "lucide-react";

import Badge from "../ui/Badge";
import Button from "../ui/Button";
import DataTable from "../ui/DataTable/DataTable";
import DesignationStatusBadge from "./DesignationStatusBadge";

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function DesignationTable({
  designations = [],
  loading = false,
  error = "",
  onRetry,
  onView,
  onEdit,
  onToggleStatus,
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  onPageChange,
}) {
  const columns = [
    {
      key: "name",
      header: "Designation",
      render: (_value, row) => (
        <div className="min-w-[170px]">
          <p
            className="text-sm font-semibold"
            style={{ color: "var(--tf-text)" }}
          >
            {row?.name || "Unnamed designation"}
          </p>
        </div>
      ),
    },

    {
      key: "department_name",
      header: "Department",
      render: (_value, row) => (
        <Badge variant="info">
          {row?.department_name || "Unknown"}
        </Badge>
      ),
    },

    {
      key: "description",
      header: "Description",
      render: (_value, row) => (
        <p
          className="max-w-[280px] truncate text-sm"
          style={{ color: "var(--tf-text-muted)" }}
          title={row?.description || ""}
        >
          {row?.description || "No description provided"}
        </p>
      ),
    },

    {
      key: "is_active",
      header: "Status",
      render: (_value, row) => (
        <DesignationStatusBadge
          isActive={row?.is_active}
        />
      ),
    },

    {
      key: "created_at",
      header: "Created",
      render: (_value, row) => (
        <span
          className="whitespace-nowrap text-sm"
          style={{ color: "var(--tf-text-muted)" }}
        >
          {formatDate(row?.created_at)}
        </span>
      ),
    },

    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      headerClassName: "text-right",
      render: (_value, row) => {
        if (!row) return null;

        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onView?.(row)}
              title="View designation"
              aria-label={`View ${row.name || "designation"}`}
            >
              <Eye size={16} />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onEdit?.(row)}
              title="Edit designation"
              aria-label={`Edit ${row.name || "designation"}`}
            >
              <Pencil size={16} />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onToggleStatus?.(row)}
              title={row.is_active ? "Deactivate" : "Activate"}
              aria-label={`${row.is_active ? "Deactivate" : "Activate"} ${row.name || "designation"}`}
            >
              <Power
                size={16}
                style={{
                  color: row.is_active
                    ? "var(--tf-danger)"
                    : "var(--tf-success)",
                }}
              />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={Array.isArray(designations) ? designations : []}
      loading={loading}
      error={error}
      onRetry={onRetry}
      getRowId={(row, index) => row?.id || index}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={10}
      totalItems={totalItems}
      onPageChange={onPageChange}
      emptyTitle="No designations found"
      emptyDescription="Create a designation or change your search and filters."
      skeletonRows={5}
    />
  );
}
