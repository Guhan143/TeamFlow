
import { useEffect, useState } from "react";
import {
  X,
  FileText,
  Link as LinkIcon,
  Plus,
  Trash2,
  Send,
  Info,
} from "lucide-react";

export default function ProjectCompletionModal({
  open,
  onClose,
  onSubmit,
  submitting = false,
  initialNotes = "",
  initialEvidenceLinks = [],
}) {
  const [completionNotes, setCompletionNotes] = useState(initialNotes);
  const [evidenceLinks, setEvidenceLinks] = useState(
    initialEvidenceLinks.length ? initialEvidenceLinks : [""]
  );
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (open) {
      setCompletionNotes(initialNotes || "");
      setEvidenceLinks(
        initialEvidenceLinks?.length ? initialEvidenceLinks : [""]
      );
      setValidationError("");
    }
  }, [open, initialNotes, initialEvidenceLinks]);

  if (!open) return null;

  const updateEvidenceLink = (index, value) => {
    setEvidenceLinks((previous) =>
      previous.map((link, currentIndex) =>
        currentIndex === index ? value : link
      )
    );
  };

  const addEvidenceLink = () => {
    if (evidenceLinks.length >= 10) return;
    setEvidenceLinks((previous) => [...previous, ""]);
  };

  const removeEvidenceLink = (index) => {
    setEvidenceLinks((previous) => {
      const updated = previous.filter(
        (_, currentIndex) => currentIndex !== index
      );
      return updated.length ? updated : [""];
    });
  };

  const validateForm = () => {
    if (completionNotes.trim().length < 10) {
      setValidationError(
        "Please enter completion notes with at least 10 characters."
      );
      return false;
    }

    const validLinks = evidenceLinks
      .map((link) => link.trim())
      .filter(Boolean);

    if (validLinks.length > 10) {
      setValidationError("You can submit a maximum of 10 evidence links.");
      return false;
    }

    const invalidLink = validLinks.find((link) => {
      try {
        const url = new URL(link);
        return !["http:", "https:"].includes(url.protocol);
      } catch {
        return true;
      }
    });

    if (invalidLink) {
      setValidationError(
        "Please enter valid HTTP or HTTPS evidence links."
      );
      return false;
    }

    setValidationError("");
    return true;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting || !validateForm()) return;

    const payload = {
      completion_notes: completionNotes.trim(),
      evidence_links: evidenceLinks
        .map((link) => link.trim())
        .filter(Boolean),
    };

    await onSubmit(payload);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          background: "var(--tf-surface)",
          borderColor: "var(--tf-border)",
          color: "var(--tf-text)",
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between border-b px-6 py-5"
          style={{ borderColor: "var(--tf-border)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl"
              style={{
                background: "color-mix(in srgb, var(--tf-primary) 12%, transparent)",
                color: "var(--tf-primary)",
              }}
            >
              <FileText size={21} />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Submit Project Completion
              </h2>
              <p
                className="mt-1 text-sm"
                style={{ color: "var(--tf-muted)" }}
              >
                Provide your completion details for review
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-2 transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 overflow-y-auto px-6 py-6"
        >
          {/* Information */}
          <div
            className="flex gap-3 rounded-xl border p-4"
            style={{
              borderColor: "var(--tf-border)",
              background: "var(--tf-bg)",
            }}
          >
            <Info
              size={19}
              className="mt-0.5 shrink-0"
              style={{ color: "var(--tf-primary)" }}
            />
            <div>
              <p className="text-sm font-medium">
                Before submitting
              </p>
              <p
                className="mt-1 text-sm leading-6"
                style={{ color: "var(--tf-muted)" }}
              >
                Make sure your project progress is 100%. Your submission
                will be reviewed by the assigned Team Leader(s), followed
                by the Team Manager.
              </p>
            </div>
          </div>

          {/* Completion Notes */}
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-medium">
              <FileText size={16} />
              Completion Notes
              <span className="text-red-500">*</span>
            </label>

            <textarea
              value={completionNotes}
              onChange={(event) => {
                setCompletionNotes(event.target.value);
                setValidationError("");
              }}
              rows={6}
              maxLength={5000}
              placeholder="Describe the completed work, implemented features, important changes, and final results..."
              disabled={submitting}
              className="w-full resize-y rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-2 disabled:opacity-60"
              style={{
                background: "var(--tf-bg)",
                borderColor: "var(--tf-border)",
                color: "var(--tf-text)",
                "--tw-ring-color": "var(--tf-primary)",
              }}
            />

            <div className="mt-2 flex justify-between gap-3 text-xs">
              <span style={{ color: "var(--tf-muted)" }}>
                Minimum 10 characters · Maximum 5000 characters
              </span>
              <span
                style={{ color: "var(--tf-muted)" }}
                className="shrink-0 tabular-nums"
              >
                {completionNotes.length}/5000
              </span>
            </div>
          </div>

          {/* Evidence Links */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm font-medium">
                <LinkIcon size={16} />
                Evidence Links
                <span
                  className="text-xs font-normal"
                  style={{ color: "var(--tf-muted)" }}
                >
                  (Optional)
                </span>
              </label>

              <span
                className="text-xs"
                style={{ color: "var(--tf-muted)" }}
              >
                {evidenceLinks.filter((link) => link.trim()).length}/10 links
              </span>
            </div>

            <div className="space-y-3">
              {evidenceLinks.map((link, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="relative min-w-0 flex-1">
                    <LinkIcon
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2"
                      style={{ color: "var(--tf-muted)" }}
                    />

                    <input
                      type="url"
                      value={link}
                      onChange={(event) =>
                        updateEvidenceLink(index, event.target.value)
                      }
                      placeholder="https://github.com/your-project"
                      disabled={submitting}
                      className="w-full rounded-xl border py-3 pl-10 pr-3 text-sm outline-none transition focus:ring-2 disabled:opacity-60"
                      style={{
                        background: "var(--tf-bg)",
                        borderColor: "var(--tf-border)",
                        color: "var(--tf-text)",
                        "--tw-ring-color": "var(--tf-primary)",
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => removeEvidenceLink(index)}
                    disabled={submitting}
                    className="rounded-lg border p-3 transition hover:bg-red-500/10 disabled:opacity-50"
                    style={{
                      borderColor: "var(--tf-border)",
                      color: "#EF4444",
                    }}
                    aria-label={`Remove evidence link ${index + 1}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addEvidenceLink}
              disabled={submitting || evidenceLinks.length >= 10}
              className="mt-3 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                color: "var(--tf-primary)",
                background:
                  "color-mix(in srgb, var(--tf-primary) 10%, transparent)",
              }}
            >
              <Plus size={16} />
              Add Evidence Link
            </button>

            <p
              className="mt-2 text-xs"
              style={{ color: "var(--tf-muted)" }}
            >
              Add GitHub repositories, deployed applications, documents,
              or other HTTP/HTTPS project evidence.
            </p>
          </div>

          {/* Validation */}
          {validationError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
              {validationError}
            </div>
          )}

          {/* Footer */}
          <div
            className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end"
            style={{ borderColor: "var(--tf-border)" }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border px-5 py-2.5 text-sm font-medium transition hover:bg-black/5 disabled:opacity-50"
              style={{
                borderColor: "var(--tf-border)",
                color: "var(--tf-text)",
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              style={{ background: "var(--tf-primary)" }}
            >
              <Send size={16} />
              {submitting ? "Submitting..." : "Submit for Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
