
import { useEffect, useState } from "react";
import {
  X,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

import Button from "../ui/Button";

export default function SubmissionReviewModal({
  open,
  task,
  onClose,
  onSubmit,
  loading = false,
  adminMode = false,
}) {
  const [decision, setDecision] = useState("approved");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setDecision("approved");
      setNote("");
      setError("");
    }
  }, [open, task?.id, task?._id]);

  if (!open || !task) return null;

  const isChangesRequested =
    decision === "changes_requested";

  const requiresNote =
    adminMode || isChangesRequested;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    const cleanNote = note.trim();

    if (requiresNote && cleanNote.length < 5) {
      setError(
        adminMode
          ? "Admin override note must contain at least 5 characters."
          : "Please explain what changes are required."
      );
      return;
    }

    setError("");

    try {
      await onSubmit?.({
        decision,
        ...(adminMode
          ? { admin_note: cleanNote }
          : { review_note: cleanNote }),
      });
    } catch (submitError) {
      setError(
        submitError?.response?.data?.detail ||
          submitError?.message ||
          "Unable to submit the review. Please try again."
      );
    }
  };

  const handleClose = () => {
    if (loading) return;
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="tf-anim-up w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >
        {/* HEADER */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--tf-border)] p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-2.5 text-[var(--tf-primary)]">
              {adminMode ? (
                <ShieldCheck size={20} />
              ) : (
                <CheckCircle2 size={20} />
              )}
            </div>

            <div>
              <h2 className="text-base font-bold text-[var(--tf-text)]">
                {adminMode
                  ? "Admin Submission Override"
                  : "Review Submission"}
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {task.title || "Selected task"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            aria-label="Close review modal"
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="space-y-5 p-5">
          {adminMode && (
            <div className="flex gap-2 rounded-xl border border-[var(--tf-primary)]/20 bg-[var(--tf-primary)]/5 p-3">
              <ShieldCheck
                size={17}
                className="mt-0.5 shrink-0 text-[var(--tf-primary)]"
              />

              <p className="text-xs leading-5 text-[var(--tf-text)]">
                This is an administrative override. Your decision
                will be recorded separately from the assigned
                reviewer's decision in the submission history.
              </p>
            </div>
          )}

          {/* DECISION */}
          <div>
            <p className="mb-2 text-sm font-semibold text-[var(--tf-text)]">
              Select your decision
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setDecision("approved");
                  setError("");
                }}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  decision === "approved"
                    ? "border-[var(--tf-success)] bg-[var(--tf-success)]/10"
                    : "border-[var(--tf-border)] hover:bg-[var(--tf-surface-secondary)]"
                }`}
              >
                <CheckCircle2
                  size={19}
                  className="shrink-0 text-[var(--tf-success)]"
                />

                <span>
                  <span className="block text-sm font-bold text-[var(--tf-text)]">
                    Approve
                  </span>

                  <span className="text-[11px] text-[var(--tf-muted)]">
                    Mark task completed
                  </span>
                </span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setDecision("changes_requested");
                  setError("");
                }}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  decision === "changes_requested"
                    ? "border-[var(--tf-danger)] bg-[var(--tf-danger)]/10"
                    : "border-[var(--tf-border)] hover:bg-[var(--tf-surface-secondary)]"
                }`}
              >
                <AlertCircle
                  size={19}
                  className="shrink-0 text-[var(--tf-danger)]"
                />

                <span>
                  <span className="block text-sm font-bold text-[var(--tf-text)]">
                    Request Changes
                  </span>

                  <span className="text-[11px] text-[var(--tf-muted)]">
                    Return task for updates
                  </span>
                </span>
              </button>
            </div>
          </div>

          {/* REVIEW NOTE */}
          <div>
            <label
              htmlFor="submission-review-note"
              className="mb-2 block text-sm font-semibold text-[var(--tf-text)]"
            >
              {adminMode
                ? "Admin override note"
                : "Review note"}

              {requiresNote && (
                <span className="ml-1 text-[var(--tf-danger)]">
                  *
                </span>
              )}
            </label>

            <textarea
              id="submission-review-note"
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                setError("");
              }}
              disabled={loading}
              rows={5}
              maxLength={2000}
              placeholder={
                decision === "approved"
                  ? "Add an approval or override comment..."
                  : "Explain what needs to be changed..."
              }
              className="w-full resize-y rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3.5 py-3 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10 disabled:opacity-60"
            />

            <div className="mt-1 flex justify-between gap-2">
              <p className="text-xs text-[var(--tf-muted)]">
                {requiresNote
                  ? "Minimum 5 characters required."
                  : "Optional for approval."}
              </p>

              <p className="text-xs text-[var(--tf-muted)]">
                {note.length}/2000
              </p>
            </div>
          </div>

          {/* ERROR */}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-[var(--tf-danger)]/10 px-3 py-2 text-xs font-medium text-[var(--tf-danger)]"
            >
              {error}
            </p>
          )}
        </div>

        {/* FOOTER */}
        <div className="flex justify-end gap-2 border-t border-[var(--tf-border)] p-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={loading}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            loading={loading}
            disabled={loading}
            className={
              decision === "changes_requested"
                ? "bg-[var(--tf-danger)] hover:opacity-90"
                : ""
            }
          >
            {loading
              ? "Submitting..."
              : adminMode
                ? "Confirm Override"
                : decision === "approved"
                  ? "Approve Submission"
                  : "Request Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
