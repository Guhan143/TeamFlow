
import {
  Eye,
  ClipboardCheck,
  FolderKanban,
  Users,
  CalendarDays,
} from "lucide-react";

import DataTable from "../ui/DataTable/DataTable";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

import SubmissionStatusBadge from "./SubmissionStatusBadge";

import {
  formatSubmissionDate,
  getSubmitterName,
  getTaskId,
  getSubmissionDate,
} from "./submissionUtils";

export default function SubmissionTable({
  tasks = [],
  loading = false,
  error = "",
  onRetry,
  onView,
  onReview,
  canReview = false,
  adminMode = false,
  reviewLabel = "Review",
  currentPage = 1,
  totalPages = 1,
  totalItems,
  pageSize = 10,
  onPageChange,
  emptyTitle = "No submissions found",
  emptyDescription = "There are no submissions to display.",
}) {
  const columns = [
    {
      key: "task",
      header: "Task",
      render: (_, task) => (
        <div className="min-w-44">
          <p className="font-semibold text-[var(--tf-text)]">
            {task.title || "Untitled task"}
          </p>

          <p className="mt-1 line-clamp-1 max-w-56 text-xs text-[var(--tf-muted)]">
            {task.description || "No description"}
          </p>
        </div>
      ),
    },

    {
      key: "submitter",
      header: "Submitted By",
      render: (_, task) => {
        const submitterName =
          getSubmitterName(task) || "Unknown User";

        const role = String(
          task.submission?.submitted_by_role || "member"
        ).replaceAll("_", " ");

        return (
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-xs font-bold text-[var(--tf-primary)]">
              {submitterName.charAt(0).toUpperCase()}
            </span>

            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--tf-text)]">
                {submitterName}
              </p>

              <p className="text-[11px] capitalize text-[var(--tf-muted)]">
                {role}
              </p>
            </div>
          </div>
        );
      },
    },

    {
      key: "project",
      header: "Project / Team",
      render: (_, task) => (
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-xs text-[var(--tf-text)]">
            <FolderKanban
              size={13}
              className="shrink-0 text-[var(--tf-muted)]"
            />
            {task.project_name || "—"}
          </p>

          <p className="flex items-center gap-1.5 text-xs text-[var(--tf-muted)]">
            <Users size={13} />
            {task.team_name || "—"}
          </p>
        </div>
      ),
    },

    {
      key: "submitted_at",
      header: "Submitted At",
      render: (_, task) => (
        <span className="flex items-center gap-1.5 text-xs text-[var(--tf-muted)]">
          <CalendarDays size={13} />

          {formatSubmissionDate(getSubmissionDate(task))}
        </span>
      ),
    },

    {
      key: "status",
      header: "Status",
      render: (_, task) => (
        <SubmissionStatusBadge status={task.status} />
      ),
    },

    {
      key: "attempts",
      header: "Attempts",
      render: (_, task) => {
        const history = Array.isArray(task.submission_history)
          ? task.submission_history
          : [];

        return (
          <Badge variant="info">
            {history.length || 1}
          </Badge>
        );
      },
    },

    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (_, task) => {
        const status = String(
          task.status || ""
        ).toLowerCase();

        const adminCanAct =
          adminMode &&
          [
            "review",
            "completed",
            "changes_requested",
          ].includes(status);

        const reviewerCanAct =
          canReview && status === "review";

        const canAct = adminMode
          ? adminCanAct
          : reviewerCanAct;

        return (
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onView?.(task)}
            >
              <Eye size={14} />
              View
            </Button>

            {canAct && (
              <Button
                size="sm"
                onClick={() => onReview?.(task)}
              >
                <ClipboardCheck size={14} />
                {adminMode ? "Override" : reviewLabel}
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
      data={tasks}
      loading={loading}
      error={error}
      onRetry={onRetry}
      getRowId={(task) => getTaskId(task)}
      currentPage={currentPage}
      totalPages={totalPages}
      totalItems={totalItems}
      pageSize={pageSize}
      onPageChange={onPageChange}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      minWidth="1050px"
    />
  );
}
