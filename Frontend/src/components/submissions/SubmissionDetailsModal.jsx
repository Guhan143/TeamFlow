
import {
  X,
  FolderKanban,
  Users,
  CalendarDays,
  UserRound,
  ClipboardList,
} from "lucide-react";

import Button from "../ui/Button";
import Badge from "../ui/Badge";

import SubmissionStatusBadge from "./SubmissionStatusBadge";
import SubmissionAttachments from "./SubmissionAttachments";
import SubmissionTimeline from "./SubmissionTimeline";

import {
  formatSubmissionDate,
  getSubmissionDate,
  getSubmitterName,
} from "./submissionUtils";

function DetailItem({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--tf-muted)]">
        {label}
      </p>

      <p className="mt-1 flex items-center gap-2 break-words text-sm font-medium text-[var(--tf-text)]">
        {Icon && (
          <Icon
            size={14}
            className="shrink-0 text-[var(--tf-muted)]"
          />
        )}
        {value || "—"}
      </p>
    </div>
  );
}

function getStatusDescription(status) {
  switch (status) {
    case "completed":
      return {
        title: "Submission Approved",
        description: "The submission has been approved.",
      };

    case "changes_requested":
      return {
        title: "Changes Requested",
        description:
          "The submitter needs to make the requested changes.",
      };

    case "review":
      return {
        title: "Waiting for Review",
        description:
          "The submission is awaiting reviewer action.",
      };

    default:
      return {
        title: status
          ? status.replaceAll("_", " ")
          : "Unknown Status",
        description: "Current task submission status.",
      };
  }
}

export default function SubmissionDetailsModal({
  open,
  task,
  onClose,
  onReview,
  canReview = false,
  canAdminOverride = false,
}) {
  if (!open || !task) return null;

  const status = String(task.status ?? "").toLowerCase();

  const submission =
    task.submission && typeof task.submission === "object"
      ? task.submission
      : {};

  const submissionHistory = Array.isArray(
    task.submission_history
  )
    ? task.submission_history
    : [];

  const attachments = Array.isArray(
    submission.attachment_urls
  )
    ? submission.attachment_urls
    : [];

  const adminCanAct =
    canAdminOverride &&
    ["review", "completed", "changes_requested"].includes(
      status
    );

  const reviewerCanAct =
    canReview && status === "review";

  const canPerformAction = adminCanAct || reviewerCanAct;

  const submittedAt = getSubmissionDate(task);
  const statusInfo = getStatusDescription(status);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
      <div className="tf-anim-up flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl">

        {/* HEADER */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--tf-border)] p-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">
                Task Submission
              </Badge>

              <SubmissionStatusBadge status={status} />
            </div>

            <h2 className="mt-2 text-lg font-bold text-[var(--tf-text)]">
              {task.title || "Task details"}
            </h2>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              Review submission information and complete history.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
          >
            <X size={19} />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5">

          {/* TASK INFORMATION */}
          <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem
              label="Submitted By"
              value={getSubmitterName(task)}
              icon={UserRound}
            />

            <DetailItem
              label="Project"
              value={task.project_name}
              icon={FolderKanban}
            />

            <DetailItem
              label="Team"
              value={task.team_name}
              icon={Users}
            />

            <DetailItem
              label="Submitted At"
              value={formatSubmissionDate(submittedAt)}
              icon={CalendarDays}
            />

            <DetailItem
              label="Priority"
              value={task.priority}
              icon={ClipboardList}
            />

            <DetailItem
              label="Due Date"
              value={task.due_date}
              icon={CalendarDays}
            />
          </section>

          {/* CURRENT STATUS */}
          <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--tf-muted)]">
              Current Submission Status
            </p>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold capitalize text-[var(--tf-text)]">
                  {statusInfo.title}
                </p>

                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  {statusInfo.description}
                </p>
              </div>

              <SubmissionStatusBadge status={status} />
            </div>
          </section>

          {/* DESCRIPTION */}
          <section>
            <h3 className="mb-2 text-sm font-bold text-[var(--tf-text)]">
              Task Description
            </h3>

            <p className="whitespace-pre-wrap rounded-xl bg-[var(--tf-surface-secondary)] p-4 text-sm leading-6 text-[var(--tf-muted)]">
              {task.description || "No task description provided."}
            </p>
          </section>

          {/* SUBMISSION NOTE */}
          <section>
            <h3 className="mb-2 text-sm font-bold text-[var(--tf-text)]">
              Latest Submission Note
            </h3>

            <p className="whitespace-pre-wrap rounded-xl border border-[var(--tf-border)] p-4 text-sm leading-6 text-[var(--tf-text)]">
              {submission.submission_note ||
                "No submission note provided."}
            </p>
          </section>

          {/* ATTACHMENTS */}
          <section>
            <h3 className="mb-3 text-sm font-bold text-[var(--tf-text)]">
              Latest Attachments
            </h3>

            <SubmissionAttachments
              attachments={attachments}
            />
          </section>

          {/* HISTORY */}
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--tf-text)]">
                Submission & Review History
              </h3>

              <Badge variant="info">
                {submissionHistory.length}{" "}
                {submissionHistory.length === 1
                  ? "Attempt"
                  : "Attempts"}
              </Badge>
            </div>

            <SubmissionTimeline
              history={submissionHistory}
              currentSubmission={submission}
            />
          </section>
        </div>

        {/* FOOTER */}
        <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--tf-border)] p-4">
          <Button
            variant="outline"
            onClick={onClose}
          >
            Close
          </Button>

          {canPerformAction && (
            <Button onClick={() => onReview?.(task)}>
              {adminCanAct
                ? "Admin Override"
                : "Review Submission"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
