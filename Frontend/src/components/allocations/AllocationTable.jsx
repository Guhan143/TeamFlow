
import { useEffect, useMemo, useState } from "react";
import {
  Eye,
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

  if (!targetId || !Array.isArray(items)) return null;

  return (
    items.find((item) => getId(item) === targetId) || null
  );
};

const getStatus = (status) =>
  String(status || "").trim().toLowerCase();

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

const getProjectName = (project) =>
  project?.name ||
  project?.project_name ||
  project?.title ||
  "Project unavailable";

const getTeamName = (team) =>
  team?.name ||
  team?.team_name ||
  "Team unavailable";

// -----------------------------------------
// Status Badge
// -----------------------------------------

function StatusBadge({ status }) {
  const normalizedStatus = getStatus(status);

  const variants = {
    active: "success",
    released: "neutral",
  };

  const labels = {
    active: "Active",
    released: "Released",
  };

  return (
    <Badge variant={variants[normalizedStatus] || "neutral"}>
      {labels[normalizedStatus] ||
        (normalizedStatus
          ? normalizedStatus.replace(/_/g, " ")
          : "Unknown")}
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
  // Normalize Data
  // -----------------------------------------

  const safeAllocations = Array.isArray(allocations)
    ? allocations
    : [];

  const safeProjects = Array.isArray(projects)
    ? projects
    : [];

  const safeTeams = Array.isArray(teams)
    ? teams
    : [];

  // -----------------------------------------
  // Pagination
  // -----------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(safeAllocations.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const currentItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;

    return safeAllocations.slice(
      start,
      start + pageSize
    );
  }, [safeAllocations, currentPage]);

  // Reset pagination when the allocation result changes.
  useEffect(() => {
    setPage(1);
  }, [allocations]);

  // -----------------------------------------
  // Table Columns
  // -----------------------------------------

  const columns = useMemo(
    () => [
      // Allocation Reference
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

      // Project
      {
        key: "project",
        header: "Project",
        accessor: (row) => {
          const project =
            typeof row.project_id === "object" &&
            row.project_id !== null
              ? row.project_id
              : findById(safeProjects, row.project_id);

          return getProjectName(project);
        },
        render: (value) => (
          <span className="font-medium text-[var(--tf-text)]">
            {value}
          </span>
        ),
      },

      // Team
      {
        key: "team",
        header: "Team",
        accessor: (row) => {
          const team =
            typeof row.team_id === "object" &&
            row.team_id !== null
              ? row.team_id
              : findById(safeTeams, row.team_id);

          return getTeamName(team);
        },
      },

      // Members
      {
        key: "members",
        header: "Members",
        accessor: (row) =>
          Array.isArray(row.member_ids)
            ? row.member_ids.length
            : 0,
        render: (value) => (
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <Users
              size={15}
              className="text-[var(--tf-muted)]"
            />

            <span className="text-sm">
              {value} {value === 1 ? "Member" : "Members"}
            </span>
          </span>
        ),
      },

      // Created Date
      {
        key: "created_at",
        header: "Created Date",
        accessor: (row) => row.created_at,
        render: (value) => (
          <span className="whitespace-nowrap text-sm text-[var(--tf-muted)]">
            {formatDate(value)}
          </span>
        ),
      },

      // Status
      {
        key: "status",
        header: "Status",
        accessor: (row) => row.status,
        render: (value) => (
          <StatusBadge status={value} />
        ),
      },

      // Actions
      {
        key: "actions",
        header: "Actions",
        accessor: () => "",
        render: (_, row) => {
          const isActive =
            getStatus(row.status) === "active";

          return (
            <div className="flex items-center gap-1 whitespace-nowrap">
              {/* View */}

              <Button
                variant="ghost"
                size="sm"
                onClick={() => onView?.(row)}
                title="View allocation details"
                aria-label={`View allocation ${
                  row.allocation_number || getId(row)
                }`}
              >
                <Eye size={16} />
              </Button>

              {/* Release */}

              {canManage && isActive && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRelease?.(row)}
                  title="Release allocation"
                  aria-label={`Release allocation ${
                    row.allocation_number || getId(row)
                  }`}
                >
                  <Archive size={16} />
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [
      safeProjects,
      safeTeams,
      canManage,
      onView,
      onRelease,
    ]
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
      getRowId={(row) =>
        getId(row) ||
        row.allocation_number ||
        `${row.project_id}-${row.team_id}-${row.created_at}`
      }
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      totalItems={safeAllocations.length}
      onPageChange={setPage}
      emptyTitle="No allocations found"
      emptyDescription="There are no allocation records matching your filters."
      skeletonRows={5}
      minWidth={950}
    />
  );
}
