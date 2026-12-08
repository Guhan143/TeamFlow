import { useState } from "react";
import {
  X,
  Paperclip,
  CalendarDays,
  UserRound,
  FolderKanban,
  CheckCircle2,
  MessageSquare,
  LoaderCircle,
} from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import taskService from "../../../services/taskService";
import { useAuthStore } from "../../../stores/authStore";

const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusConfig = {
  review: { label: "Pending Review", variant: "warning" },
  completed: { label: "Approved", variant: "success" },
  changes_requested: {
    label: "Changes Requested",
    variant: "danger",
  },
};

function DetailItem({ label, children }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-[var(--tf-muted)]">{label}</p>
      <div className="text-sm text-[var(--tf-text)]">{children || "—"}</div>
    </div>
  );
}

export default function ManagerReviewDetails({
  task,
  onClose,
  onReviewed,
  projects = [],
  teams = [],
}) {
  const user = useAuthStore((state) => state.user);
  const currentUserId = user?.id ?? user?._id;

  const [reviewNote, setReviewNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  if (!task) return null;

  const project = projects.find(
    (item) => String(item.id) === String(task.project_id),
  );

  const team = teams.find((item) => String(item.id) === String(task.team_id));

  const submission = task.submission || {};
  const submittedBy = submission.submitted_by;
  const submittedByRole = submission.submitted_by_role;

  // Team Leader is stored separately from regular team members.
  const teamLeader = team?.team_leader;

  const member = teams
    .flatMap((item) => item.members || [])
    .find((item) => String(item.id) === String(submittedBy));

  const submitterName =
    submittedByRole === "team_leader"
      ? teamLeader?.name || "Team Leader"
      : member?.name || "Team member";

  const submitterRole =
    submittedByRole === "team_leader"
      ? "Team Leader"
      : submittedByRole === "member"
        ? "Member"
        : "";

  const status = statusConfig[task.status] || {
    label: task.status || "Unknown",
    variant: "neutral",
  };

  const attachments = submission.attachment_urls || [];

  // Only the Manager assigned to this submission can see review actions.
  const canReview =
    task.status === "review" &&
    submission.reviewer_role === "team_manager" &&
    currentUserId &&
    String(submission.reviewer_id) === String(currentUserId);

  const handleReview = async (decision) => {
    if (submitting) return;

    const trimmedNote = reviewNote.trim();

    if (decision === "changes_requested" && !trimmedNote) {
      setActionError("Please provide feedback before requesting changes.");
      return;
    }

    try {
      setSubmitting(true);
      setActionError("");

      await taskService.reviewTask(task.id, {
        decision,
        review_note: decision === "changes_requested" ? trimmedNote : null,
      });

      // Refresh the parent list and KPI statistics after success.
      await onReviewed?.();
    } catch (error) {
      setActionError(
        error?.response?.data?.detail ||
          error?.response?.data?.message ||
          error?.message ||
          "Unable to submit the review. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <button
        type="button"
        aria-label="Close review details"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[var(--tf-border)] bg-[var(--tf-card)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--tf-border)] p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--tf-muted)]">
              Task submission
            </p>

            <h2 className="mt-1 text-xl font-semibold text-[var(--tf-text)]">
              {task.title || "Task details"}
            </h2>

            <div className="mt-3">
              <Badge variant={status.variant}>{status.label}</Badge>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Details */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
            <h3 className="mb-4 font-semibold text-[var(--tf-text)]">
              Task information
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DetailItem label="Project">
                <span className="inline-flex items-center gap-2">
                  <FolderKanban size={15} />
                  {project?.name || "—"}
                </span>
              </DetailItem>

              <DetailItem label="Team">{team?.name || "—"}</DetailItem>

              <DetailItem label="Submitted by">
                <span className="inline-flex items-center gap-2">
                  <UserRound size={15} />
                  {submitterName}
                  {submitterRole && (
                    <span className="text-xs text-[var(--tf-muted)]">
                      ({submitterRole})
                    </span>
                  )}
                </span>
              </DetailItem>

              <DetailItem label="Submitted on">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays size={15} />
                  {formatDateTime(submission.submitted_at)}
                </span>
              </DetailItem>

              <DetailItem label="Priority">{task.priority || "—"}</DetailItem>

              <DetailItem label="Progress">
                {`${task.progress ?? 0}%`}
              </DetailItem>

              <DetailItem label="Due date">
                {formatDateTime(task.due_date)}
              </DetailItem>

              <DetailItem label="Last updated">
                {formatDateTime(task.updated_at)}
              </DetailItem>
            </div>
          </section>

          {/* Task description */}
          <section>
            <h3 className="mb-2 font-semibold text-[var(--tf-text)]">
              Task description
            </h3>

            <p className="whitespace-pre-wrap rounded-xl border border-[var(--tf-border)] p-4 text-sm leading-6 text-[var(--tf-muted)]">
              {task.description || "No description provided."}
            </p>
          </section>

          {/* Submission note */}
          <section>
            <h3 className="mb-2 font-semibold text-[var(--tf-text)]">
              Submission note
            </h3>

            <p className="whitespace-pre-wrap rounded-xl border border-[var(--tf-border)] p-4 text-sm leading-6 text-[var(--tf-text)]">
              {submission.submission_note || "No submission note provided."}
            </p>
          </section>

          {/* Attachments */}
          <section>
            <h3 className="mb-3 font-semibold text-[var(--tf-text)]">
              Attachments ({attachments.length})
            </h3>

            {attachments.length > 0 ? (
              <div className="space-y-2">
                {attachments.map((url, index) => (
                  <a
                    key={`${url}-${index}`}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 rounded-lg border border-[var(--tf-border)] p-3 text-sm text-[var(--tf-text)] transition hover:bg-[var(--tf-surface-secondary)]"
                  >
                    <Paperclip size={16} className="text-[var(--tf-muted)]" />

                    <span className="min-w-0 flex-1 truncate">
                      {url.split("/").pop() || `Attachment ${index + 1}`}
                    </span>

                    <span className="text-xs text-[var(--tf-muted)]">Open</span>
                  </a>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-[var(--tf-border)] p-4 text-sm text-[var(--tf-muted)]">
                No attachments submitted.
              </p>
            )}
          </section>

          {/* Previous review feedback */}
          {task.review_note && (
            <section>
              <h3 className="mb-2 font-semibold text-[var(--tf-text)]">
                Review note
              </h3>

              <p className="whitespace-pre-wrap rounded-xl border border-[var(--tf-border)] p-4 text-sm leading-6 text-[var(--tf-text)]">
                {task.review_note}
              </p>
            </section>
          )}

          {task.reviewed_at && (
            <DetailItem label="Reviewed on">
              {formatDateTime(task.reviewed_at)}
            </DetailItem>
          )}

          {/* Manager review actions */}
          {canReview && (
            <section className="space-y-4 rounded-xl border border-[var(--tf-border)] p-4">
              <div>
                <h3 className="font-semibold text-[var(--tf-text)]">
                  Review submission
                </h3>

                <p className="mt-1 text-sm text-[var(--tf-muted)]">
                  Approve this submission or provide feedback if changes are
                  required.
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="manager-review-note"
                  className="text-sm font-medium text-[var(--tf-text)]"
                >
                  Feedback
                  <span className="ml-1 text-[var(--tf-muted)]">
                    (required for requesting changes)
                  </span>
                </label>

                <textarea
                  id="manager-review-note"
                  rows={4}
                  value={reviewNote}
                  onChange={(event) => setReviewNote(event.target.value)}
                  placeholder="Enter feedback for the Team Leader..."
                  disabled={submitting}
                  className="w-full resize-y rounded-lg border border-[var(--tf-border)] bg-[var(--tf-card)] p-3 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)] disabled:opacity-60"
                />
              </div>

              {actionError && (
                <p className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-500">
                  {actionError}
                </p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="primary"
                  className="flex-1"
                  disabled={submitting}
                  onClick={() => handleReview("approved")}
                >
                  {submitting ? (
                    <LoaderCircle size={16} className="mr-2 animate-spin" />
                  ) : (
                    <CheckCircle2 size={16} className="mr-2" />
                  )}
                  Approve Submission
                </Button>

                <Button
                  variant="outline"
                  className="flex-1"
                  disabled={submitting || !reviewNote.trim()}
                  onClick={() => handleReview("changes_requested")}
                >
                  <MessageSquare size={16} className="mr-2" />
                  Request Changes
                </Button>
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--tf-border)] p-4">
          <Button
            variant="secondary"
            className="w-full"
            onClick={onClose}
            disabled={submitting}
          >
            Close Details
          </Button>
        </div>
      </aside>
    </div>
  );
}
