
import { Eye } from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import DataTable from "../../../components/ui/DataTable/DataTable";

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusConfig = {
  review: {
    label: "Pending Review",
    variant: "warning",
  },
  completed: {
    label: "Approved",
    variant: "success",
  },
  changes_requested: {
    label: "Changes Requested",
    variant: "danger",
  },
};

const priorityConfig = {
  urgent: "danger",
  high: "warning",
  medium: "info",
  low: "neutral",
};

export default function ManagerReviewTable({
  reviews = [],
  loading = false,
  error = null,
  currentPage = 1,
  totalPages = 1,
  pageSize = 10,
  totalItems = 0,
  onPageChange,
  onView,
  projects = [],
  teams = [],
}) {
  const projectMap = new Map(
    projects.map((project) => [String(project.id), project.name])
  );

  const teamMap = new Map(
    teams.map((team) => [String(team.id), team])
  );

  const memberMap = new Map();

  teams.forEach((team) => {
    (team.members || []).forEach((member) => {
      memberMap.set(String(member.id), member.name);
    });
  });

  const columns = [
    {
      key: "title",
      header: "Task",
      render: (_, task = {}) => (
        <div className="min-w-[180px]">
          <p className="font-semibold text-[var(--tf-text)]">
            {task.title || "Untitled task"}
          </p>
          <p className="mt-1 text-xs text-[var(--tf-muted)]">
            {task.id ? `ID: ${String(task.id).slice(-8)}` : "—"}
          </p>
        </div>
      ),
    },
    {
      key: "project_id",
      header: "Project",
      render: (_, task = {}) => (
        <span className="text-sm text-[var(--tf-text)]">
          {projectMap.get(String(task.project_id)) || "—"}
        </span>
      ),
    },
    {
      key: "team_id",
      header: "Team",
      render: (_, task = {}) => (
        <span className="text-sm text-[var(--tf-text)]">
          {teamMap.get(String(task.team_id))?.name || "—"}
        </span>
      ),
    },
    {
      key: "submission",
      header: "Submitted By",
      render: (_, task = {}) => {
        const submittedBy = task.submission?.submitted_by;

        return (
          <span className="text-sm text-[var(--tf-text)]">
            {memberMap.get(String(submittedBy)) || "Team member"}
          </span>
        );
      },
    },
    {
      key: "submission",
      header: "Submitted Date",
      render: (_, task = {}) => (
        <span className="whitespace-nowrap text-sm text-[var(--tf-muted)]">
          {formatDate(task.submission?.submitted_at)}
        </span>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (_, task = {}) => (
        <Badge variant={priorityConfig[task.priority] || "neutral"}>
          {task.priority || "—"}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (_, task = {}) => {
        const config = statusConfig[task.status] || {
          label: task.status || "Unknown",
          variant: "neutral",
        };

        return <Badge variant={config.variant}>{config.label}</Badge>;
      },
    },
    {
      key: "actions",
      header: "Action",
      render: (_, task = {}) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onView?.(task)}
        >
          <Eye size={15} className="mr-1.5" />
          View
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={reviews}
      loading={loading}
      error={error}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      totalItems={totalItems}
      onPageChange={onPageChange}
      getRowId={(task) => task.id}
      emptyTitle="No review submissions found"
      emptyDescription="Submitted tasks will appear here when they enter a review-related status."
      skeletonRows={5}
      minWidth="1000px"
    />
  );
}
