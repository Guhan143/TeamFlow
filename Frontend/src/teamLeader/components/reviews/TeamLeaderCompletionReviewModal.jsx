
import { useEffect, useState } from "react";

import {
  X,
  CheckCircle2,
  PauseCircle,
  MessageSquareWarning,
  ClipboardCheck,
} from "lucide-react";

import Button from "../../../components/ui/Button";
import Textarea from "../../../components/ui/Textarea";
import Badge from "../../../components/ui/Badge";

const decisions = [
  {
    value: "approved",
    label: "Approve",
    description: "Your team approves the project completion.",
    icon: CheckCircle2,
    color: "success",
  },
  {
    value: "on_hold",
    label: "On Hold",
    description: "Pause the review until further clarification.",
    icon: PauseCircle,
    color: "warning",
  },
  {
    value: "changes_requested",
    label: "Request Changes",
    description: "Return the submission for required corrections.",
    icon: MessageSquareWarning,
    color: "danger",
  },
];

export default function TeamLeaderCompletionReviewModal({
  open = false,
  project = null,
  loading = false,
  onClose,
  onSubmit,
}) {
  const [decision, setDecision] = useState("approved");
  const [comments, setComments] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setDecision("approved");
      setComments("");
      setError("");
    }
  }, [open, project?.id, project?._id]);

  if (!open || !project) return null;

  const requiresComments =
    decision === "on_hold" ||
    decision === "changes_requested";

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (requiresComments && !comments.trim()) {
      setError(
        "Please provide comments for this review decision."
      );
      return;
    }

    if (comments.trim().length > 3000) {
      setError("Comments cannot exceed 3000 characters.");
      return;
    }

    setError("");

    await onSubmit?.({
      decision,
      comments: comments.trim() || null,
    });
  };

  const projectName =
    project.name ||
    project.project_name ||
    "Untitled Project";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onClose?.();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="completion-review-title"
        className="tf-anim-up flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--tf-border)] p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              <ClipboardCheck size={20} />
            </div>

            <div>
              <h2
                id="completion-review-title"
                className="text-base font-bold text-[var(--tf-text)]"
              >
                Review Project Completion
              </h2>

              <p className="mt-1 text-xs leading-5 text-[var(--tf-muted)]">
                Review the submission and select your decision.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close review modal"
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)] disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit}
          className="min-h-0 space-y-5 overflow-y-auto p-5"
        >
          {/* Project summary */}
          <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
            <p className="text-xs font-medium text-[var(--tf-muted)]">
              Project
            </p>

            <h3 className="mt-1 text-sm font-bold text-[var(--tf-text)]">
              {projectName}
            </h3>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant="info">
                Team Leader Review
              </Badge>

              <Badge variant="warning">
                {String(
                  project.my_team_leader_review?.status ||
                    "waiting"
                )
                  .replace(/[_-]/g, " ")
                  .replace(/\b\w/g, (char) =>
                    char.toUpperCase()
                  )}
              </Badge>
            </div>
          </div>

          {/* Decision options */}
          <div>
            <label className="mb-3 block text-sm font-semibold text-[var(--tf-text)]">
              Select Review Decision
            </label>

            <div className="space-y-3">
              {decisions.map((item) => {
                const Icon = item.icon;
                const selected = decision === item.value;

                const selectedStyles = {
                  success:
                    "border-[var(--tf-success)] bg-[var(--tf-success)]/5",
                  warning:
                    "border-[var(--tf-warning)] bg-[var(--tf-warning)]/5",
                  danger:
                    "border-[var(--tf-danger)] bg-[var(--tf-danger)]/5",
                };

                const iconStyles = {
                  success: "text-[var(--tf-success)]",
                  warning: "text-[var(--tf-warning)]",
                  danger: "text-[var(--tf-danger)]",
                };

                return (
                  <button
                    key={item.value}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setDecision(item.value);
                      setError("");
                    }}
                    className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                      selected
                        ? selectedStyles[item.color]
                        : "border-[var(--tf-border)] hover:bg-[var(--tf-surface-secondary)]"
                    }`}
                  >
                    <div
                      className={`mt-0.5 ${iconStyles[item.color]}`}
                    >
                      <Icon size={21} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--tf-text)]">
                        {item.label}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-[var(--tf-muted)]">
                        {item.description}
                      </p>
                    </div>

                    <span
                      className={`mt-1 h-4 w-4 shrink-0 rounded-full border-2 ${
                        selected
                          ? "border-[var(--tf-primary)] bg-[var(--tf-primary)] ring-2 ring-[var(--tf-primary)]/20"
                          : "border-[var(--tf-border)]"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Comments */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="text-sm font-semibold text-[var(--tf-text)]">
                Review Comments
                {requiresComments && (
                  <span className="ml-1 text-[var(--tf-danger)]">
                    *
                  </span>
                )}
              </label>

              <span className="text-xs text-[var(--tf-muted)]">
                {comments.length}/3000
              </span>
            </div>

            <Textarea
              value={comments}
              onChange={(event) => {
                setComments(event.target.value);
                setError("");
              }}
              placeholder={
                decision === "approved"
                  ? "Add optional approval comments..."
                  : decision === "on_hold"
                    ? "Explain why this review is on hold..."
                    : "Describe the changes required from the member..."
              }
              rows={4}
              maxLength={3000}
              disabled={loading}
            />

            {requiresComments && (
              <p className="mt-1.5 text-xs text-[var(--tf-muted)]">
                Comments are required for this decision.
              </p>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-3 text-xs text-[var(--tf-danger)]"
            >
              {error}
            </p>
          )}

          {/* Footer */}
          <div className="flex flex-col-reverse justify-end gap-2 border-t border-[var(--tf-border)] pt-4 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={onClose}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={loading}
              disabled={loading}
            >
              <ClipboardCheck size={16} />
              Submit Review
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
