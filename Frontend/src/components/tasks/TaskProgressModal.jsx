import { useEffect, useState } from "react";
import { X } from "lucide-react";

export default function TaskProgressModal({ task, onClose, onSave, saving }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgress(task?.progress ?? 0);
  }, [task]);

  if (!task) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(Number(progress));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[var(--tf-text)]">
            Update progress
          </h2>
          <button type="button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <p className="mt-2 text-sm text-[var(--tf-muted)]">{task.title}</p>

        <div className="mt-7">
          <div className="flex justify-between text-sm text-[var(--tf-text)]">
            <span>Progress</span>
            <strong>{progress}%</strong>
          </div>

          <input
            type="range"
            min="0"
            max="99"
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            className="mt-4 w-full accent-[var(--tf-primary)]"
          />

          <div className="mt-2 flex justify-between text-xs text-[var(--tf-muted)]">
            <span>0%</span>
            <span>99%</span>
          </div>
          <p className="mt-3 text-xs text-[var(--tf-muted)]">
            To mark the work complete, submit it for review instead of setting
            progress to 100%.
          </p>
        </div>

        <div className="mt-7 flex justify-end gap-3">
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
            {saving ? "Saving..." : "Save progress"}
          </button>
        </div>
      </form>
    </div>
  );
}
