
import {
  Eye,
  MoreHorizontal,
  Archive,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Users,
} from "lucide-react";

import { useEffect, useState } from "react";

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
// Component
// -----------------------------------------

export default function AllocationTable({
  allocations = [],
  projects = [],
  teams = [],
  loading,
  onView,
  onRelease,
  canManage,
}) {
  const [page, setPage] = useState(1);
  const [openMenu, setOpenMenu] = useState(null);

  const pageSize = 8;

  const totalPages = Math.max(
    1,
    Math.ceil(allocations.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;

  const currentItems = allocations.slice(start, start + pageSize);

 useEffect(() => {
  setPage(1);
  setOpenMenu(null);
}, [allocations]);
  // -----------------------------------------
  // Theme Styles
  // -----------------------------------------

  const borderStyle = {
    borderColor: "var(--tf-border)",
  };

  const mutedStyle = {
    color: "var(--tf-muted)",
  };

  const paginationButtonStyle = {
    borderColor: "var(--tf-border)",
    color: "var(--tf-text)",
    backgroundColor: "var(--tf-surface)",
  };

  const statusStyles = {
    active: {
      backgroundColor:
        "color-mix(in srgb, var(--tf-success) 12%, transparent)",
      color: "var(--tf-success)",
    },
    released: {
      backgroundColor:
        "color-mix(in srgb, var(--tf-danger) 10%, transparent)",
      color: "var(--tf-danger)",
    },
  };

  // -----------------------------------------
  // Pagination
  // -----------------------------------------

  const handlePage = (nextPage) => {
    setPage(Math.max(1, Math.min(nextPage, totalPages)));
    setOpenMenu(null);
  };

  const visiblePages = Array.from(
    { length: totalPages },
    (_, index) => index + 1
  ).filter(
    (number) =>
      number >= Math.max(1, currentPage - 2) &&
      number <= Math.min(totalPages, currentPage + 2)
  );

  // -----------------------------------------
  // UI
  // -----------------------------------------

  return (
    <div
      className="overflow-hidden rounded-xl border"
      style={{
        backgroundColor: "var(--tf-surface)",
        borderColor: "var(--tf-border)",
      }}
    >
      {/* Header */}

      <div
        className="flex items-center justify-between border-b px-5 py-4"
        style={borderStyle}
      >
        <div>
          <h3
            className="font-semibold"
            style={{ color: "var(--tf-text)" }}
          >
            Allocation List
          </h3>

          <p className="mt-1 text-xs" style={mutedStyle}>
            {allocations.length} allocation records found
          </p>
        </div>

        <span
          className="rounded-lg px-3 py-1.5 text-xs font-medium"
          style={{
            backgroundColor: "var(--tf-surface-secondary)",
            color: "var(--tf-text)",
          }}
        >
          {allocations.length} Records
        </span>
      </div>

      {/* Table */}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[950px] text-left">
          <thead>
            <tr style={{ backgroundColor: "var(--tf-surface-secondary)" }}>
              {[
                "Allocation Reference",
                "Project",
                "Team",
                "Members",
                "Created Date",
                "Status",
                "Action",
              ].map((heading) => (
                <th
                  key={heading}
                  className="px-5 py-4 text-xs font-semibold uppercase tracking-wide"
                  style={mutedStyle}
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan="7"
                  className="py-12 text-center text-sm"
                  style={mutedStyle}
                >
                  Loading allocations...
                </td>
              </tr>
            ) : currentItems.length === 0 ? (
              <tr>
                <td
                  colSpan="7"
                  className="py-12 text-center text-sm"
                  style={mutedStyle}
                >
                  No allocation records found.
                </td>
              </tr>
            ) : (
              currentItems.map((item) => {
                const allocationId = getId(item);
                const itemStatus = item.status?.toLowerCase();

                const project = findById(projects, item.project_id);
                const team = findById(teams, item.team_id);

                const projectName =
                  project?.name ||
                  project?.project_name ||
                  project?.title ||
                  "Project unavailable";

                const teamName =
                  team?.name ||
                  team?.team_name ||
                  "Team unavailable";

                return (
                  <tr
                    key={allocationId}
                    className="border-t transition hover:opacity-90"
                    style={borderStyle}
                  >
                    {/* Allocation Reference */}

                    <td className="px-5 py-4">
                      <span
                        className="rounded-md px-2.5 py-1.5 text-xs font-semibold"
                        style={{
                          backgroundColor:
                            "color-mix(in srgb, var(--tf-primary) 10%, transparent)",
                          color: "var(--tf-primary)",
                        }}
                      >
                        {item.allocation_number || "Reference pending"}
                      </span>
                    </td>

                    {/* Project */}

                    <td className="px-5 py-4">
                      <span
                        className="text-sm font-medium"
                        style={{ color: "var(--tf-text)" }}
                      >
                        {projectName}
                      </span>
                    </td>

                    {/* Team */}

                    <td className="px-5 py-4">
                      <span
                        className="text-sm font-normal"
                        style={{ color: "var(--tf-text)" }}
                      >
                        {teamName}
                      </span>
                    </td>

                    {/* Members */}

                    <td className="px-5 py-4">
                      <div
                        className="flex items-center gap-2 text-sm"
                        style={{ color: "var(--tf-text)" }}
                      >
                        <Users size={15} style={mutedStyle} />
                        {item.member_ids?.length || 0} Members
                      </div>
                    </td>

                    {/* Created Date */}

                    <td
                      className="px-5 py-4 text-sm"
                      style={mutedStyle}
                    >
                      {formatDate(item.created_at)}
                    </td>

                    {/* Status */}

                    <td className="px-5 py-4">
                      <span
                        className="inline-flex rounded-full px-3 py-1 text-xs font-medium capitalize"
                        style={
                          statusStyles[itemStatus] || {
                            backgroundColor: "var(--tf-surface-secondary)",
                            color: "var(--tf-muted)",
                          }
                        }
                      >
                        {item.status || "Unknown"}
                      </span>
                    </td>

                    {/* Actions */}

                    <td className="relative px-5 py-4">
                      <button
                        type="button"
                        aria-label="Allocation actions"
                        aria-expanded={openMenu === allocationId}
                        onClick={() =>
                          setOpenMenu(
                            openMenu === allocationId
                              ? null
                              : allocationId
                          )
                        }
                        className="rounded-lg p-2 transition hover:opacity-70"
                        style={mutedStyle}
                      >
                        <MoreHorizontal size={19} />
                      </button>

                      {openMenu === allocationId && (
                        <div
                          className="absolute right-8 top-10 z-30 w-40 rounded-lg border p-1 shadow-lg"
                          style={{
                            backgroundColor: "var(--tf-surface)",
                            borderColor: "var(--tf-border)",
                          }}
                        >
                          {/* View Details */}

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenu(null);
                              onView(item);
                            }}
                            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition hover:opacity-70"
                            style={{ color: "var(--tf-text)" }}
                          >
                            <Eye size={15} />
                            View Details
                          </button>

                          {/* Release */}

                          {canManage && itemStatus === "active" && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenu(null);
                                onRelease(item);
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm transition hover:opacity-70"
                              style={{ color: "var(--tf-danger)" }}
                            >
                              <Archive size={15} />
                              Release
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}

      <div
        className="flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        style={borderStyle}
      >
        <p className="text-sm" style={mutedStyle}>
          Showing {allocations.length ? start + 1 : 0} to{" "}
          {Math.min(start + pageSize, allocations.length)} of{" "}
          {allocations.length.toLocaleString("en-IN")} records
        </p>

        <div className="flex items-center gap-1">
          {/* First */}

          <button
            type="button"
            onClick={() => handlePage(1)}
            disabled={currentPage === 1}
            aria-label="First page"
            className="rounded-lg border p-2 transition hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-30"
            style={paginationButtonStyle}
          >
            <ChevronsLeft size={16} />
          </button>

          {/* Previous */}

          <button
            type="button"
            onClick={() => handlePage(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Previous page"
            className="rounded-lg border p-2 transition hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-30"
            style={paginationButtonStyle}
          >
            <ChevronLeft size={16} />
          </button>

          {/* Page Numbers */}

          {visiblePages.map((number) => (
            <button
              type="button"
              key={number}
              onClick={() => handlePage(number)}
              className="h-9 min-w-9 rounded-lg px-3 text-sm font-medium transition"
              style={
                currentPage === number
                  ? {
                      backgroundColor: "var(--tf-primary)",
                      color: "#FFFFFF",
                    }
                  : paginationButtonStyle
              }
            >
              {number}
            </button>
          ))}

          {/* Next */}

          <button
            type="button"
            onClick={() => handlePage(currentPage + 1)}
            disabled={currentPage === totalPages}
            aria-label="Next page"
            className="rounded-lg border p-2 transition hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-30"
            style={paginationButtonStyle}
          >
            <ChevronRight size={16} />
          </button>

          {/* Last */}

          <button
            type="button"
            onClick={() => handlePage(totalPages)}
            disabled={currentPage === totalPages}
            aria-label="Last page"
            className="rounded-lg border p-2 transition hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-30"
            style={paginationButtonStyle}
          >
            <ChevronsRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
