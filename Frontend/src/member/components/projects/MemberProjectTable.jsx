
import { Eye, FolderKanban } from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import ProgressBar from "../../../components/ui/ProgressBar";
import DataTable from "../../../components/ui/DataTable/DataTable";

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

const statusVariants = {
  active: "success",
  "in progress": "info",
  completed: "success",
  planning: "info",
  "on hold": "warning",
  cancelled: "danger",
};

const priorityVariants = {
  low: "neutral",
  medium: "info",
  high: "warning",
  critical: "danger",
  urgent: "danger",
};

const formatLabel = (value) => {
  if (!value) return "Unknown";

  return String(value)
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
};

export default function MemberProjectTable({
  projects = [],
  loading = false,
  error = "",
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  onPageChange,
  onRetry,
  onView,
}) {
  const columns = [
    {
      key: "name",
      header: "Project",
      render: (_, project) => {
        const projectName =
          project.name ||
          project.title ||
          project.project_name ||
          "Untitled Project";

        const projectCode =
          project.project_code ||
          project.code ||
          "";

        return (
          <div className="flex min-w-48 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              <FolderKanban size={19} />
            </div>

            <div className="min-w-0">
              <p className="truncate font-semibold text-[var(--tf-text)]">
                {projectName}
              </p>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {projectCode || "Project"}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "manager_name",
      header: "Project Manager",
      render: (_, project) => (
        <span className="text-sm text-[var(--tf-text)]">
          {project.manager_name || "Not available"}
        </span>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (_, project) => {
        const priority = normalize(project.priority) || "medium";

        return (
          <Badge variant={priorityVariants[priority] || "neutral"}>
            {formatLabel(priority)}
          </Badge>
        );
      },
    },
    {
      key: "progress",
      header: "Progress",
      render: (_, project) => {
        const progress = Math.min(
          100,
          Math.max(0, Number(project.progress ?? 0))
        );

        return (
          <div className="min-w-28 space-y-2">
            <ProgressBar value={progress} color="primary" />

            <p className="text-xs font-semibold text-[var(--tf-muted)]">
              {progress}%
            </p>
          </div>
        );
      },
    },
    {
      key: "start_date",
      header: "Start Date",
      render: (_, project) =>
        formatDate(project.start_date),
    },
    {
      key: "deadline",
      header: "Deadline",
      render: (_, project) =>
        formatDate(project.deadline),
    },
    {
      key: "status",
      header: "Status",
      render: (_, project) => {
        const status = normalize(project.status) || "planning";

        return (
          <Badge variant={statusVariants[status] || "neutral"}>
            {formatLabel(status)}
          </Badge>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (_, project) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onView?.(project)}
        >
          <Eye size={15} />
          View
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={projects}
      loading={loading}
      error={error}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      totalItems={totalItems}
      onPageChange={onPageChange}
      onRetry={onRetry}
      emptyTitle="No projects found"
      emptyDescription="Projects assigned to your teams will appear here."
      skeletonRows={5}
      minWidth="1050px"
    />
  );
}
