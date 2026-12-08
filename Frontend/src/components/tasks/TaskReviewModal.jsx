
import { useState } from "react";
import {
  X,
  ClipboardCheck,
  CheckCircle2,
  MessageSquareText,
  AlertCircle,
  Paperclip,
  ExternalLink,
  User,
} from "lucide-react";

import Button from "../ui/Button";

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3.5 py-2.5 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10 disabled:opacity-60";

export default function TaskReviewModal({
  task,
  onClose,
  onSave,
  saving = false,
}) {
  const [decision, setDecision] = useState("approved");
  const [reviewNote, setReviewNote] = useState("");
  const [error, setError] = useState("");

  if (!task) return null;

  const submission = task.submission || {};

  const attachments = Array.isArray(submission.attachment_urls)
    ? submission.attachment_urls
    : [];

  const submittedBy =
    submission.submitted_by_name ||
    submission.submitted_by?.name ||
    "Team member";

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const trimmedNote = reviewNote.trim();

    if (decision === "changes_requested" && !trimmedNote) {
      setError("Please explain what needs to be changed.");
      return;
    }

    if (trimmedNote.length > 2000) {
      setError("Review note cannot exceed 2000 characters.");
      return;
    }

    setError("");

    await onSave({
      decision,
      review_note: trimmedNote || null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose?.();
        }
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--tf-border)] px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              <ClipboardCheck size={21} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-[var(--tf-text)]">
                Review Submission
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Review the submitted work and provide feedback.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="rounded-xl p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)] disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-5 overflow-y-auto px-5 py-5">
          {/* Task information */}
          <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--tf-muted)]">
              Task under review
            </p>

            <p className="mt-2 text-sm font-semibold leading-6 text-[var(--tf-text)]">
              {task.title}
            </p>
          </div>

          {/* Submission information */}
          <div>
            <div className="mb-2 flex items-center gap-2">
              <MessageSquareText
                size={16}
                className="text-[var(--tf-muted)]"
              />

              <p className="text-xs font-bold uppercase tracking-wider text-[var(--tf-muted)]">
                Submission details
              </p>
            </div>

            <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4">
              <div className="mb-3 flex items-center gap-2 text-xs text-[var(--tf-muted)]">
                <User size={14} />
                <span>Submitted by: {submittedBy}</span>
              </div>

              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-[var(--tf-text)]">
                {submission.submission_note ||
                  "No submission note provided."}
              </p>
            </div>
          </div>

          {/* Attachments */}
          {attachments.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Paperclip
                  size={16}
                  className="text-[var(--tf-muted)]"
                />

                <p className="text-xs font-bold uppercase tracking-wider text-[var(--tf-muted)]">
                  Attachments ({attachments.length})
                </p>
              </div>

              <div className="space-y-2">
                {attachments.map((url, index) => (
                  <a
                    key={`${url}-${index}`}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--tf-border)] p-3 text-sm text-[var(--tf-primary)] transition hover:bg-[var(--tf-surface-secondary)]"
                  >
                    <span className="truncate">
                      Attachment {index + 1}
                    </span>

                    <ExternalLink
                      size={15}
                      className="shrink-0"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Decision */}
          <div>
            <label
              htmlFor="review-decision"
              className="text-sm font-semibold text-[var(--tf-text)]"
            >
              Review Decision <span className="text-rose-500">*</span>
            </label>

            <select
              id="review-decision"
              required
              disabled={saving}
              className={fieldClass}
              value={decision}
              onChange={(event) => {
                setDecision(event.target.value);
                setError("");
              }}
            >
              <option value="approved">Approve and complete</option>
              <option value="changes_requested">Request changes</option>
            </select>
          </div>

          {/* Review note */}
          <div>
            <label
              htmlFor="review-note"
              className="text-sm font-semibold text-[var(--tf-text)]"
            >
              Review Note{" "}
              {decision === "changes_requested" ? (
                <span className="text-rose-500">*</span>
              ) : (
                <span className="font-normal text-[var(--tf-muted)]">
                  (Optional)
                </span>
              )}
            </label>

            <textarea
              id="review-note"
              required={decision === "changes_requested"}
              maxLength={2000}
              rows={4}
              disabled={saving}
              className={`${fieldClass} resize-y`}
              value={reviewNote}
              onChange={(event) => {
                setReviewNote(event.target.value);
                setError("");
              }}
              placeholder={
                decision === "changes_requested"
                  ? "Explain what needs to be corrected..."
                  : "Add feedback about the submitted work..."
              }
            />

            <p className="mt-1.5 text-right text-xs text-[var(--tf-muted)]">
              {reviewNote.length}/2000
            </p>
          </div>

          {/* Validation error */}
          {error && (
            <p className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-sm text-rose-500">
              {error}
            </p>
          )}

          {/* Decision information */}
          {decision === "approved" ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
              <CheckCircle2
                size={17}
                className="mt-0.5 shrink-0 text-emerald-500"
              />

              <p className="text-xs leading-5 text-[var(--tf-muted)]">
                Approving this submission will mark the task as completed.
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0 text-amber-500"
              />

              <p className="text-xs leading-5 text-[var(--tf-muted)]">
                The submitter will need to make the requested changes and
                submit the task again.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-[var(--tf-border)] px-5 py-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            loading={saving}
            disabled={saving}
          >
            <ClipboardCheck size={16} />
            Submit Review
          </Button>
        </div>
      </form>
    </div>
  );
}
