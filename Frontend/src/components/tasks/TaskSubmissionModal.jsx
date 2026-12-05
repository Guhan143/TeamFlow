import { useState } from "react";
import { X } from "lucide-react";

const fieldClass =
  "w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-[var(--tf-primary)]";

export default function TaskSubmissionModal({ task, onClose, onSave, saving }) {
  const [note, setNote] = useState("");
  const [attachments, setAttachments] = useState("");

  if (!task) return null;

  const handleSubmit = (e) => {
    e.preventDefault();

    const urls = attachments
      .split("\n")
      .map((url) => url.trim())
      .filter(Boolean);

    onSave({
      submission_note: note.trim(),
      attachment_urls: urls,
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
            Submit task
          </h2>
          <button type="button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <p className="mt-2 text-sm text-[var(--tf-muted)]">{task.title}</p>

        <div className="mt-5 space-y-4">
          <label className="block text-sm text-[var(--tf-text)]">
            Submission note *
            <textarea
              required
              minLength={5}
              maxLength={3000}
              rows={5}
              className={`${fieldClass} mt-1`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Explain the work you completed..."
            />
          </label>

          <label className="block text-sm text-[var(--tf-text)]">
            Attachment URLs
            <textarea
              rows={3}
              className={`${fieldClass} mt-1`}
              value={attachments}
              onChange={(e) => setAttachments(e.target.value)}
              placeholder={"Enter one URL per line (maximum 10)"}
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
            {saving ? "Submitting..." : "Submit for review"}
          </button>
        </div>
      </form>
    </div>
  );
}
