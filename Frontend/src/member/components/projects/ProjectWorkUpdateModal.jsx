
import {
  X,
  Save,
  FileText,
  Activity,
} from "lucide-react";

import Button from "../../../components/ui/Button";

export default function ProjectWorkUpdateModal({
  open,
  progress,
  onProgressChange,
  workDescription,
  onWorkDescriptionChange,
  onSave,
  saving = false,
  onClose,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="tf-anim-fade w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg)] shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
              <Activity size={20} />
            </div>

            <div>
              <h2 className="text-base font-bold text-[var(--tf-text)]">
                Update My Work
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Record your latest project progress.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-border)] hover:text-[var(--tf-text)] disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        {/* Form */}
        <div className="space-y-5 p-5">

          {/* Progress */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <label className="text-sm font-semibold text-[var(--tf-text)]">
                Project Progress
              </label>

              <span className="text-lg font-bold text-[var(--tf-primary)]">
                {progress}%
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={progress}
              disabled={saving}
              onChange={(event) =>
                onProgressChange(Number(event.target.value))
              }
              className="w-full cursor-pointer accent-[var(--tf-primary)] disabled:opacity-50"
            />

            <div className="mt-2 flex justify-between text-xs text-[var(--tf-muted)]">
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Work Description */}
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--tf-text)]">
              <FileText size={16} />
              Work Description
            </label>

            <textarea
              rows={5}
              value={workDescription}
              disabled={saving}
              onChange={(event) =>
                onWorkDescriptionChange(event.target.value)
              }
              placeholder="Describe the work you have completed..."
              className="w-full resize-y rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-3 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)] disabled:opacity-50"
            />

            <p className="mt-1 text-right text-xs text-[var(--tf-muted)]">
              {workDescription.length} characters
            </p>
          </div>

          {/* Information */}
          <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-3">
            <p className="text-xs leading-5 text-[var(--tf-muted)]">
              Save your progress regularly. Once your project reaches 100%,
              you can submit it for Team Leader and Team Manager review.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-[var(--tf-border)] p-5">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            onClick={onSave}
            loading={saving}
            disabled={saving || !workDescription.trim()}
          >
            <Save size={16} />
            {saving ? "Saving..." : "Save Work"}
          </Button>
        </div>
      </div>
    </div>
  );
}
