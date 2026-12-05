
import {
  Eye,
  Pencil,
  Trash2,
  Users,
  CalendarDays,
  Activity,
} from "lucide-react";

import DataTable from "../ui/DataTable/DataTable";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ProgressBar from "../ui/ProgressBar";

const statusConfig = {
  planning: { label: "Planning", variant: "info" },
  in_progress: { label: "In Progress", variant: "success" },
  on_hold: { label: "On Hold", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "danger" },
};

const priorityConfig = {
  low: { label: "Low", variant: "neutral" },
  medium: { label: "Medium", variant: "info" },
  high: { label: "High", variant: "warning" },
  critical: { label: "Critical", variant: "danger" },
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

const ProjectTable = ({
  projects = [],
  loading = false,
  error = "",
  currentPage = 1,
  totalPages = 1,
  pageSize = 10,
  totalItems = 0,
  onPageChange,
  onRetry,
  onView,
  onEdit,
  onManageTeams,
  onUpdateStatus,
  onDelete,
}) => {
  const columns = [
    {
      header: "Project",
      accessor: (project) => project.name,
      render: (_, project) => (
        <div className="min-w-[180px]">
          <p className="font-semibold text-[var(--tf-text)]">
            {project.name || "Untitled Project"}
          </p>

          <p className="mt-1 max-w-[250px] truncate text-xs text-[var(--tf-muted)]">
            {project.description || "No description"}
          </p>
        </div>
      ),
    },

    {
      header: "Teams",
      accessor: (project) => project.team_ids,
      render: (_, project) => (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onManageTeams?.(project)}
          disabled={!onManageTeams}
          aria-label={`Manage teams for ${project.name || "project"}`}
        >
          <Users size={15} />
          {project.team_ids?.length || 0}
        </Button>
      ),
    },

    {
      header: "Priority",
      accessor: (project) => project.priority,
      render: (value) => {
        const config =
          priorityConfig[value] || priorityConfig.medium;

        return (
          <Badge variant={config.variant}>
            {config.label}
          </Badge>
        );
      },
    },

    {
      header: "Status",
      accessor: (project) => project.status,
      render: (value) => {
        const config =
          statusConfig[value] || statusConfig.planning;

        return (
          <Badge variant={config.variant}>
            {config.label}
          </Badge>
        );
      },
    },

    {
      header: "Progress",
      accessor: (project) => project.progress,
      render: (value) => {
        const progress = Math.min(
          100,
          Math.max(0, Number(value) || 0),
        );

        return (
          <div className="min-w-[120px]">
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-[var(--tf-muted)]">
                Progress
              </span>

              <span className="font-semibold text-[var(--tf-text)]">
                {progress}%
              </span>
            </div>

            <ProgressBar value={progress} />
          </div>
        );
      },
    },

    {
      header: "Deadline",
      accessor: (project) => project.deadline,
      render: (value, project) => (
        <div className="min-w-[120px]">
          <div className="flex items-center gap-2 text-sm text-[var(--tf-text)]">
            <CalendarDays
              size={14}
              className="text-[var(--tf-muted)]"
            />

            {formatDate(value)}
          </div>

          {project.is_overdue ? (
            <p className="mt-1 text-xs text-[var(--tf-danger)]">
              Overdue
            </p>
          ) : project.remaining_days !== undefined &&
            project.remaining_days !== null ? (
            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              {project.remaining_days === 0
                ? "Due today"
                : `${project.remaining_days} days left`}
            </p>
          ) : null}
        </div>
      ),
    },

    {
      header: "Actions",
      accessor: (project) => project.id || project._id,
      render: (_, project) => (
        <div className="flex items-center gap-1 whitespace-nowrap">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onView?.(project)}
            aria-label={`View ${project.name || "project"}`}
            tooltip="View project"
          >
            <Eye size={16} />
          </Button>

          {onUpdateStatus && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onUpdateStatus(project)}
              aria-label={`Update status for ${project.name || "project"}`}
              tooltip="Update status"
            >
              <Activity size={16} />
            </Button>
          )}

          {onEdit && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onEdit(project)}
              aria-label={`Edit ${project.name || "project"}`}
              tooltip="Edit project"
            >
              <Pencil size={16} />
            </Button>
          )}

          {onDelete && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onDelete(project)}
              aria-label={`Delete ${project.name || "project"}`}
              tooltip="Delete project"
            >
              <Trash2 size={16} />
            </Button>
          )}
        </div>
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
      getRowId={(project) => project.id || project._id}
      emptyTitle="No projects found"
      emptyDescription="Create a project or change your filters to see results."
      skeletonRows={5}
      minWidth="1000px"
    />
  );
};

export default ProjectTable;
