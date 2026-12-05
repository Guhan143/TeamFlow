
import { Eye, Pencil, Power } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import DataTable from "../ui/DataTable/DataTable";

export default function UsersTable({
  users,
  loading,
  error,
  page,
  totalPages,
  totalItems,
  onPageChange,
  onRetry,
  onView,
  onEdit,
  onToggleStatus,
}) {
  const columns = [
    {
      key: "user",
      header: "User",
      render: (_, row) => (
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-sm font-semibold text-[var(--tf-primary)]">
            {row.name?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="min-w-0">
            <p className="truncate font-medium text-[var(--tf-text)]">
              {row.name || "Unknown User"}
            </p>
            <p className="truncate text-xs text-[var(--tf-muted)]">
              {row.email || "—"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (value) => (
        <span className="text-sm capitalize text-[var(--tf-text)]">
          {value?.replaceAll("_", " ") || "—"}
        </span>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      render: (value) => (
        <span className="text-sm text-[var(--tf-muted)]">
          {value || "—"}
        </span>
      ),
    },
    {
      key: "is_active",
      header: "Status",
      render: (value) => (
        <Badge variant={value ? "success" : "neutral"}>
          {value ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "created_at",
      header: "Joined",
      render: (value) => (
        <span className="text-sm text-[var(--tf-muted)]">
          {value
            ? new Date(value).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Kolkata",
              })
            : "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      render: (_, row) => {
        const isAdmin = row.role === "admin";

        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              title="View user"
              aria-label={`View ${row.name}`}
              onClick={() => onView(row)}
            >
              <Eye size={17} />
            </Button>

            {!isAdmin && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  title="Edit user"
                  aria-label={`Edit ${row.name}`}
                  onClick={() => onEdit(row)}
                >
                  <Pencil size={17} />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  title={row.is_active ? "Deactivate user" : "Activate user"}
                  aria-label={
                    row.is_active
                      ? `Deactivate ${row.name}`
                      : `Activate ${row.name}`
                  }
                  onClick={() => onToggleStatus(row)}
                >
                  <Power
                    size={17}
                    className={
                      row.is_active
                        ? "text-[var(--tf-danger)]"
                        : "text-[var(--tf-success)]"
                    }
                  />
                </Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={users}
      loading={loading}
      error={error}
      currentPage={page}
      totalPages={totalPages}
      pageSize={10}
      totalItems={totalItems}
      onPageChange={onPageChange}
      onRetry={onRetry}
      getRowId={(row) => row.id}
      emptyTitle="No users found"
      emptyDescription="Try changing your filters or create a new user."
    />
  );
}
