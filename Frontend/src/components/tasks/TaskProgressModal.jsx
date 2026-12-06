
import { useEffect, useState } from "react";
import {
  X,
  Activity,
  Gauge,
  Info,
  CheckCircle2,
} from "lucide-react";

import Card from "../ui/Card";
import Button from "../ui/Button";

export default function TaskProgressModal({
  task,
  onClose,
  onSave,
  saving = false,
}) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgress(task?.progress ?? 0);
  }, [task]);

  if (!task) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave(Number(progress));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <Card className="w-full max-w-md overflow-hidden !p-0 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--tf-border)] px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              <Activity size={21} />
            </div>

            <div>
              <h2 className="text-base font-bold text-[var(--tf-text)]">
                Update Progress
              </h2>
              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Record your latest task progress.
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={saving}
            className="h-9 w-9 !p-0"
            aria-label="Close modal"
          >
            <X size={18} />
          </Button>
        </div>

        <div className="space-y-6 px-5 py-5">
          <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[var(--tf-muted)]">
              <Gauge size={15} />
              TASK
            </div>

            <p className="text-sm font-semibold leading-6 text-[var(--tf-text)]">
              {task.title}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="task-progress"
                  className="text-sm font-semibold text-[var(--tf-text)]"
                >
                  Completion Progress
                </label>

                <span className="rounded-lg bg-[var(--tf-primary)]/10 px-3 py-1.5 text-lg font-bold tabular-nums text-[var(--tf-primary)]">
                  {progress}%
                </span>
              </div>

              <input
                id="task-progress"
                type="range"
                min="0"
                max="99"
                value={progress}
                onChange={(event) =>
                  setProgress(Number(event.target.value))
                }
                disabled={saving}
                className="mt-6 w-full cursor-pointer accent-[var(--tf-primary)] disabled:cursor-not-allowed"
              />

              <div className="mt-2 flex justify-between text-xs text-[var(--tf-muted)]">
                <span>0%</span>
                <span>99%</span>
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-[var(--tf-surface-secondary)]">
                <div
                  className="h-full rounded-full bg-[var(--tf-primary)] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-[var(--tf-warning)]/20 bg-[var(--tf-warning)]/5 p-4">
              <Info
                size={17}
                className="mt-0.5 shrink-0 text-[var(--tf-warning)]"
              />

              <div>
                <p className="text-sm font-semibold text-[var(--tf-text)]">
                  Ready for review?
                </p>
                <p className="mt-1 text-xs leading-5 text-[var(--tf-muted)]">
                  Progress cannot be manually set to 100%. Submit your
                  completed task for review and approval.
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-[var(--tf-border)] pt-5 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </Button>

              <Button type="submit" loading={saving}>
                <CheckCircle2 size={16} />
                Save Progress
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}
