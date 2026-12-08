
import {
  Eye,
  ClipboardCheck,
  CalendarDays,
  UserRound,
} from "lucide-react";

import DataTable from "../../../components/ui/DataTable/DataTable";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import ProgressBar from "../../../components/ui/ProgressBar";

const normalizeStatus = (status) =>
  String(status || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

const formatStatus = (status) => {
  if (!status) return "Not Available";

  return String(status)
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
};

const getStatusVariant = (status) => {
  const normalized = normalizeStatus(status);

  const variants = {
    waiting: "warning",
    "on hold": "warning",
    approved: "success",
    completed: "success",
    "changes requested": "danger",
    "tl review": "info",
    "manager review": "info",
    "not submitted": "neutral",
  };

  return variants[normalized] || "neutral";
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

const getReviewProgress = (project) => {
  const reviews =
    project.completion_review?.team_leader_reviews || [];

  if (reviews.length === 0) {
    return { approved: 0, total: 0, percentage: 0 };
  }

  const approved = reviews.filter(
    (review) =>
      normalizeStatus(review.status) === "approved"
  ).length;

  return {
    approved,
    total: reviews.length,
    percentage: Math.round(
      (approved / reviews.length) * 100
    ),
  };
};

const canReviewProject = (project) => {
  const overallStatus = normalizeStatus(
    project.completion_review?.status
  );

  const myStatus = normalizeStatus(
    project.my_team_leader_review?.status
  );

  return (
    overallStatus === "tl review" &&
    ["waiting", "on hold"].includes(myStatus)
  );
};

export default function TeamLeaderCompletionTable({
  projects = [],
  loading = false,
  error = "",
  currentPage = 1,
  totalPages = 1,
  pageSize = 10,
  totalItems,
  onPageChange,
  onView,
  onReview,
  onRetry,
}) {
  const columns = [
    {
      key: "project",
      header: "Project",
      render: (_, project) => (
        <div className="min-w-[190px]">
          <p className="font-semibold text-[var(--tf-text)]">
            {project.name || project.project_name || "Untitled Project"}
          </p>

          <p className="mt-1 text-xs text-[var(--tf-muted)]">
            {project.description
              ? `${project.description.slice(0, 65)}${
                  project.description.length > 65 ? "..." : ""
                }`
              : "No description available"}
          </p>
        </div>
      ),
    },
    {
      key: "submittedBy",
      header: "Submitted By",
      render: (_, project) => (
        <div className="flex min-w-[140px] items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
            <UserRound size={15} />
          </div>

          <div>
            <p className="font-medium text-[var(--tf-text)]">
              {project.completion_review?.submitted_by_name ||
                "Unknown Member"}
            </p>

            <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
              Project submission
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "submittedAt",
      header: "Submitted Date",
      render: (_, project) => (
        <div className="flex items-center gap-2 text-xs text-[var(--tf-muted)]">
          <CalendarDays size={15} />

          <span>
            {formatDate(
              project.completion_review?.submitted_at
            )}
          </span>
        </div>
      ),
    },
    {
      key: "myReview",
      header: "My Review",
      render: (_, project) => {
        const status =
          project.my_team_leader_review?.status;

        return (
          <Badge variant={getStatusVariant(status)}>
            {formatStatus(status)}
          </Badge>
        );
      },
    },
    {
      key: "approvalProgress",
      header: "Team Approval",
      render: (_, project) => {
        const progress = getReviewProgress(project);

        return (
          <div className="min-w-[130px] space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--tf-text)]">
                {progress.approved}/{progress.total}
              </span>

              <span className="text-[var(--tf-muted)]">
                {progress.percentage}%
              </span>
            </div>

            <ProgressBar
              value={progress.percentage}
              color={
                progress.percentage === 100
                  ? "success"
                  : "primary"
              }
            />
          </div>
        );
      },
    },
    {
      key: "overallStatus",
      header: "Completion Status",
      render: (_, project) => {
        const status =
          project.completion_review?.status;

        return (
          <Badge variant={getStatusVariant(status)}>
            {formatStatus(status)}
          </Badge>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      headerClassName: "text-right",
      render: (_, project) => {
        const actionable = canReviewProject(project);

        return (
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onView?.(project)}
            >
              <Eye size={15} />
              View
            </Button>

            {actionable && (
              <Button
                size="sm"
                onClick={() => onReview?.(project)}
              >
                <ClipboardCheck size={15} />
                Review
              </Button>
            )}
          </div>
        );
      },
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
      totalItems={totalItems ?? projects.length}
      onPageChange={onPageChange}
      onRetry={onRetry}
      getRowId={(project) =>
        project.id || project._id
      }
      emptyTitle="No completion reviews found"
      emptyDescription="There are no project completion submissions matching your filters."
      skeletonRows={5}
      minWidth="1100px"
    />
  );
}
