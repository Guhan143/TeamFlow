
import { useState } from "react";
import { X, Paperclip, AlertCircle, Send } from "lucide-react";

import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";

export default function MemberTaskSubmission({
  task,
  open,
  onClose,
  onSubmit,
}) {
  const [note, setNote] = useState("");
  const [attachments, setAttachments] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open || !task) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const trimmedNote = note.trim();

    if (trimmedNote.length < 5) {
      setError("Please enter at least 5 characters in your submission note.");
      return;
    }

    if (trimmedNote.length > 3000) {
      setError("Submission note cannot exceed 3000 characters.");
      return;
    }

    const attachmentUrls = attachments
      .split("\n")
      .map((url) => url.trim())
      .filter(Boolean);

    if (attachmentUrls.length > 10) {
      setError("You can add a maximum of 10 attachment links.");
      return;
    }

    const invalidUrl = attachmentUrls.find((url) => {
      try {
        const parsed = new URL(url);
        return !["http:", "https:"].includes(parsed.protocol);
      } catch {
        return true;
      }
    });

    if (invalidUrl) {
      setError("Please provide valid HTTP or HTTPS attachment links.");
      return;
    }

    try {
      setSubmitting(true);

      await onSubmit?.({
        submission_note: trimmedNote,
        attachment_urls: attachmentUrls,
      });

      setNote("");
      setAttachments("");
      onClose?.();
    } catch (err) {
      setError(err.message || "Unable to submit this task. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="tf-anim-up w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl">
        <div className="flex items-start justify-between border-b border-[var(--tf-border)] p-5">
          <div>
            <h2 className="text-base font-bold text-[var(--tf-text)]">
              Submit Task for Review
            </h2>
            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              Add your completion notes and supporting links.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close submission"
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--tf-muted)]">
              Task
            </p>
            <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
              {task.title}
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="member-submission-note"
              className="block text-sm font-semibold text-[var(--tf-text)]"
            >
              Completion Notes <span className="text-[var(--tf-danger)]">*</span>
            </label>

            <textarea
              id="member-submission-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={5}
              maxLength={3000}
              placeholder="Explain what you completed, important changes, and anything the reviewer should know..."
              className="w-full resize-y rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3.5 py-3 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10"
              disabled={submitting}
            />

            <p className="text-right text-xs text-[var(--tf-muted)]">
              {note.length}/3000 characters · Minimum 5
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="member-submission-attachments"
              className="flex items-center gap-2 text-sm font-semibold text-[var(--tf-text)]"
            >
              <Paperclip size={15} />
              Attachment Links
              <span className="font-normal text-[var(--tf-muted)]">
                (Optional)
              </span>
            </label>

            <textarea
              id="member-submission-attachments"
              value={attachments}
              onChange={(event) => setAttachments(event.target.value)}
              rows={3}
              placeholder={"Paste one HTTP/HTTPS link per line\nhttps://example.com/file"}
              className="w-full resize-y rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3.5 py-3 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10"
              disabled={submitting}
            />

            <p className="text-xs text-[var(--tf-muted)]">
              Maximum 10 links. Use one link per line.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-3 text-sm text-[var(--tf-danger)]">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="flex flex-col-reverse justify-end gap-2 border-t border-[var(--tf-border)] pt-4 sm:flex-row">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>

            <Button type="submit" loading={submitting}>
              <Send size={15} />
              Submit for Review
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
