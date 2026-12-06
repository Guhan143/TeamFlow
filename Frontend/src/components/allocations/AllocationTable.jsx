
import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  MoreHorizontal,
  Archive,
  Users,
} from "lucide-react";

import DataTable from "../ui/DataTable/DataTable";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

// -----------------------------------------
// Helpers
// -----------------------------------------

const getId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value.id || value._id || "");
  }

  return String(value);
};

const findById = (items = [], id) => {
  const targetId = getId(id);

  if (!targetId) return null;

  return items.find((item) => getId(item) === targetId) || null;
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// -----------------------------------------
// Status Badge
// -----------------------------------------

function StatusBadge({ status }) {
  const normalizedStatus = status?.toLowerCase();

  const variants = {
    active: "success",
    released: "neutral",
  };

  return (
    <Badge variant={variants[normalizedStatus] || "neutral"}>
      {status || "Unknown"}
    </Badge>
  );
}

// -----------------------------------------
// Component
// -----------------------------------------

export default function AllocationTable({
  allocations = [],
  projects = [],
  teams = [],
  loading = false,
  error = "",
  onRetry,
  onView,
  onRelease,
  canManage = false,
}) {
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // -----------------------------------------
  // Pagination
  // -----------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(allocations.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const currentItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;

    return allocations.slice(start, start + pageSize);
  }, [allocations, currentPage]);

  // Reset page when filters change the displayed records.
  useEffect(() => {
    setPage(1);
  }, [allocations]);

  // -----------------------------------------
  // Table Columns
  // -----------------------------------------

  const columns = useMemo(
    () => [
      {
        key: "allocation_number",
        header: "Allocation Reference",
        accessor: (row) => row.allocation_number,
        render: (value) => (
          <span className="font-semibold text-[var(--tf-primary)]">
            {value || "Reference pending"}
          </span>
        ),
      },
      {
        key: "project",
        header: "Project",
        accessor: (row) => {
          const project = findById(projects, row.project_id);

          return (
            project?.name ||
            project?.project_name ||
            project?.title ||
            "Project unavailable"
          );
        },
        render: (value) => (
          <span className="font-medium text-[var(--tf-text)]">
            {value}
          </span>
        ),
      },
      {
        key: "team",
        header: "Team",
        accessor: (row) => {
          const team = findById(teams, row.team_id);

          return team?.name || team?.team_name || "Team unavailable";
        },
      },
      {
        key: "members",
        header: "Members",
        accessor: (row) => row.member_ids?.length || 0,
        render: (value) => (
          <span className="inline-flex items-center gap-2">
            <Users
              size={15}
              className="text-[var(--tf-muted)]"
            />
            {value} Members
          </span>
        ),
      },
      {
        key: "created_at",
        header: "Created Date",
        accessor: (row) => row.created_at,
        render: (value) => formatDate(value),
      },
      {
        key: "status",
        header: "Status",
        accessor: (row) => row.status,
        render: (value) => <StatusBadge status={value} />,
      },
      {
        key: "actions",
        header: "Actions",
        accessor: () => "",
        render: (_, row) => {
          const allocationId = getId(row);
          const isActive = row.status?.toLowerCase() === "active";

          return (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onView?.(row)}
                title="View allocation details"
              >
                <Eye size={16} />
              </Button>

              {canManage && isActive && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRelease?.(row)}
                  title="Release allocation"
                >
                  <Archive size={16} />
                </Button>
              )}

              <span
                className="text-xs text-[var(--tf-muted)]"
                title={`Allocation ID: ${allocationId}`}
              >
                {/* ID intentionally not displayed */}
              </span>
            </div>
          );
        },
      },
    ],
    [projects, teams, canManage, onView, onRelease]
  );

  // -----------------------------------------
  // Render
  // -----------------------------------------

  return (
    <DataTable
      columns={columns}
      data={currentItems}
      loading={loading}
      error={error}
      onRetry={onRetry}
      getRowId={(row) => getId(row)}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      totalItems={allocations.length}
      onPageChange={setPage}
      emptyTitle="No allocations found"
      emptyDescription="There are no allocation records matching your filters."
      skeletonRows={5}
      minWidth={950}
    />
  );
}
