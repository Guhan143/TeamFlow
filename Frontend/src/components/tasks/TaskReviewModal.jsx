import { useState } from "react";
import { X } from "lucide-react";

const fieldClass =
  "w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-[var(--tf-primary)]";

export default function TaskReviewModal({ task, onClose, onSave, saving }) {
  const [decision, setDecision] = useState("approved");
  const [reviewNote, setReviewNote] = useState("");

  if (!task) return null;

  const handleSubmit = (e) => {
    e.preventDefault();

    onSave({
      decision,
      review_note: reviewNote.trim() || null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[var(--tf-text)]">
            Review submission
          </h2>
          <button type="button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <p className="mt-2 text-sm font-medium text-[var(--tf-text)]">
          {task.title}
        </p>

        <div className="mt-5 rounded-lg bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs font-semibold text-[var(--tf-muted)]">
            MEMBER SUBMISSION
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--tf-text)]">
            {task.submission?.submission_note || "No submission note provided."}
          </p>
        </div>

        <div className="mt-5 space-y-4">
          <label className="block text-sm text-[var(--tf-text)]">
            Decision *
            <select
              required
              className={`${fieldClass} mt-1`}
              value={decision}
              onChange={(e) => setDecision(e.target.value)}
            >
              <option value="approved">Approve and complete</option>
              <option value="changes_requested">Request changes</option>
            </select>
          </label>

          <label className="block text-sm text-[var(--tf-text)]">
            Review note {decision === "changes_requested" ? "*" : "(optional)"}
            <textarea
              required={decision === "changes_requested"}
              minLength={decision === "changes_requested" ? 1 : undefined}
              maxLength={2000}
              rows={4}
              className={`${fieldClass} mt-1`}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Write feedback for the member..."
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--tf-border)] px-4 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            disabled={saving}
            className="rounded-lg bg-[var(--tf-primary)] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Submit review"}
          </button>
        </div>
      </form>
    </div>
  );
}
