
import { useState } from "react";
import { X, ClipboardCheck, CheckCircle2, RotateCcw } from "lucide-react";

export default function TeamLeaderTaskReviewModal({
  task,
  onClose,
  onReview,
  saving = false,
}) {
  const [decision, setDecision] = useState("approved");
  const [reviewNote, setReviewNote] = useState("");
  const [error, setError] = useState("");

  if (!task) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (decision === "changes_requested" && reviewNote.trim().length < 1) {
      setError("Please provide a reason for requesting changes.");
      return;
    }

    try {
      await onReview(task, {
        decision,
        review_note: reviewNote.trim() || null,
      });
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
        err?.message ||
        "Unable to submit the review."
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] p-5">
          <div className="flex items-center gap-3">
            <ClipboardCheck className="text-[var(--tf-primary)]" size={21} />
            <div>
              <h2 className="font-semibold text-[var(--tf-text)]">Review Submission</h2>
              <p className="text-xs text-[var(--tf-muted)]">{task.title}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--tf-muted)]">
              Member Submission
            </p>
            <p className="mt-2 text-sm text-[var(--tf-text)]">
              {task.submission?.submission_note || "No submission note provided."}
            </p>
            <p className="mt-2 text-xs text-[var(--tf-muted)]">
              Submitted by: {task.submission?.submitted_by_name || "Team member"}
            </p>
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
              {error}
            </p>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
              Review Decision
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDecision("approved")}
                className={`rounded-xl border p-3 text-left ${decision === "approved" ? "border-emerald-500 bg-emerald-500/10" : "border-[var(--tf-border)]"}`}
              >
                <CheckCircle2 size={19} className="mb-2 text-emerald-500" />
                <span className="block text-sm font-semibold text-[var(--tf-text)]">Approve</span>
                <span className="text-xs text-[var(--tf-muted)]">Mark task completed</span>
              </button>

              <button
                type="button"
                onClick={() => setDecision("changes_requested")}
                className={`rounded-xl border p-3 text-left ${decision === "changes_requested" ? "border-orange-500 bg-orange-500/10" : "border-[var(--tf-border)]"}`}
              >
                <RotateCcw size={19} className="mb-2 text-orange-500" />
                <span className="block text-sm font-semibold text-[var(--tf-text)]">Request Changes</span>
                <span className="text-xs text-[var(--tf-muted)]">Send back to member</span>
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-[var(--tf-text)]">
              Review Note {decision === "changes_requested" ? "*" : "(Optional)"}
            </label>
            <textarea
              rows={3}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Write your feedback..."
              className="mt-2 w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-3 text-sm text-[var(--tf-text)] outline-none focus:border-[var(--tf-primary)]"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-[var(--tf-border)] pt-4">
            <button type="button" onClick={onClose} className="rounded-xl border border-[var(--tf-border)] px-4 py-2.5 text-sm font-semibold text-[var(--tf-text)]">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-[var(--tf-primary)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
              {saving ? "Submitting..." : "Submit Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
