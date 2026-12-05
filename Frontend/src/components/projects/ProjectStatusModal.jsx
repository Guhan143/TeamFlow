
import { useEffect, useState } from "react";

import {
  X,
  Activity,
  CircleCheck,
  ChevronDown,
} from "lucide-react";

import Button from "../ui/Button";
import Badge from "../ui/Badge";

const statusOptions = [
  { value: "planning", label: "Planning" },
  { value: "in_progress", label: "In Progress" },
  { value: "on_hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const ProjectStatusModal = ({
  isOpen,
  onClose,
  onSubmit,
  project = null,
  loading = false,
}) => {
  const [status, setStatus] = useState("planning");
  const [progress, setProgress] = useState(0);
  const [errors, setErrors] = useState("");

  useEffect(() => {
    if (!isOpen || !project) return;

    setStatus(project.status || "planning");
    setProgress(Number(project.progress ?? 0));
    setErrors("");
  }, [isOpen, project]);

  if (!isOpen || !project) return null;

  const handleClose = () => {
    if (!loading) onClose?.();
  };

  const handleStatusChange = (value) => {
    setStatus(value);

    if (value === "completed") {
      setProgress(100);
    } else if (status === "completed" && progress === 100) {
      setProgress(0);
    }

    setErrors("");
  };

  const handleProgressChange = (value) => {
    setProgress(Number(value));
    setErrors("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (loading) return;

    const numericProgress = Number(progress);

    if (
      !Number.isInteger(numericProgress) ||
      numericProgress < 0 ||
      numericProgress > 100
    ) {
      setErrors("Progress must be a whole number between 0 and 100.");
      return;
    }

    if (status === "completed" && numericProgress !== 100) {
      setErrors("A completed project must have 100% progress.");
      return;
    }

    onSubmit?.({
      status,
      progress: numericProgress,
    });
  };

  const statusVariants = {
    planning: "info",
    in_progress: "success",
    on_hold: "warning",
    completed: "success",
    cancelled: "danger",
  };

  const currentStatus =
    statusOptions.find((item) => item.value === status)?.label || status;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-status-title"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3">
              <Activity
                size={22}
                className="text-[var(--tf-primary)]"
              />
            </div>

            <div>
              <h2
                id="project-status-title"
                className="text-lg font-bold text-[var(--tf-text)]"
              >
                Update Project Status
              </h2>

              <p className="text-sm text-[var(--tf-muted)]">
                {project.name}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClose}
            disabled={loading}
            aria-label="Close status modal"
          >
            <X size={20} />
          </Button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          {/* Status */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="project-status"
                className="text-sm font-medium text-[var(--tf-text)]"
              >
                Project Status
              </label>

              <Badge variant={statusVariants[status] || "neutral"}>
                {currentStatus}
              </Badge>
            </div>

            <div className="relative">
              <select
                id="project-status"
                value={status}
                onChange={(event) =>
                  handleStatusChange(event.target.value)
                }
                disabled={loading}
                className="h-11 w-full appearance-none rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg)] px-4 pr-10 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
              />
            </div>
          </section>

          {/* Progress */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="project-progress"
                className="text-sm font-medium text-[var(--tf-text)]"
              >
                Completion Progress
              </label>

              <span className="text-xl font-bold text-[var(--tf-primary)]">
                {progress}%
              </span>
            </div>

            <input
              id="project-progress"
              type="range"
              min="0"
              max="100"
              step="1"
              value={progress}
              onChange={(event) =>
                handleProgressChange(event.target.value)
              }
              disabled={loading || status === "completed"}
              className="w-full cursor-pointer accent-[var(--tf-primary)] disabled:cursor-not-allowed"
            />

            <div className="flex justify-between text-xs text-[var(--tf-muted)]">
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>

            {status === "completed" && (
              <div className="flex items-center gap-2 rounded-lg bg-[var(--tf-success)]/10 p-3 text-xs text-[var(--tf-success)]">
                <CircleCheck size={16} />
                Completed projects automatically have 100% progress.
              </div>
            )}
          </section>

          {/* Error */}
          {errors && (
            <div className="rounded-lg bg-[var(--tf-danger)]/10 p-3 text-sm text-[var(--tf-danger)]">
              {errors}
            </div>
          )}

          {/* Footer */}
          <div className="flex flex-col-reverse gap-3 border-t border-[var(--tf-border)] pt-5 sm:flex-row sm:justify-end">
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
              variant="primary"
              loading={loading}
              disabled={loading}
            >
              Update Project
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProjectStatusModal;
