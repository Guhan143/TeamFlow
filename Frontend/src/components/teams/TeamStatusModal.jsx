
import {
  X,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
} from "lucide-react";

import Button from "../ui/Button";
import Badge from "../ui/Badge";

export default function TeamStatusModal({
  open,
  onClose,
  team,
  onConfirm,
  loading = false,
}) {
  if (!open || !team) return null;

  const isActive = Boolean(team.is_active);
  const nextStatus = !isActive;

  const handleConfirm = async () => {
    if (loading) return;
    await onConfirm?.(nextStatus);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading
        ) {
          onClose?.();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="team-status-title"
        className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >

        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-[var(--tf-border)] p-5">
          <div>
            <h2
              id="team-status-title"
              className="text-lg font-bold text-[var(--tf-text)]"
            >
              Change Team Status
            </h2>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              Manage team availability
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={loading}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={19} />
          </Button>
        </div>

        {/* CONTENT */}

        <div className="space-y-5 p-5 sm:p-6">

          {/* STATUS ICON */}

          <div className="flex justify-center">
            <div
              className={`rounded-full p-5 ${
                nextStatus
                  ? "bg-[var(--tf-success)]/10 text-[var(--tf-success)]"
                  : "bg-[var(--tf-danger)]/10 text-[var(--tf-danger)]"
              }`}
            >
              {nextStatus ? (
                <ShieldCheck size={34} />
              ) : (
                <ShieldAlert size={34} />
              )}
            </div>
          </div>

          {/* CONFIRMATION MESSAGE */}

          <div className="text-center">
            <h3 className="text-base font-bold text-[var(--tf-text)]">
              {nextStatus
                ? "Activate this team?"
                : "Deactivate this team?"}
            </h3>

            <p className="mt-2 text-sm text-[var(--tf-muted)]">
              Are you sure you want to{" "}
              {nextStatus ? "activate" : "deactivate"}{" "}
              <span className="font-semibold text-[var(--tf-text)]">
                {team.name}
              </span>
              ?
            </p>
          </div>

          {/* CURRENT AND NEW STATUS */}

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
            <div>
              <p className="text-xs text-[var(--tf-muted)]">
                Current Status
              </p>

              <div className="mt-2">
                <Badge
                  variant={isActive ? "success" : "warning"}
                >
                  {isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>

            <div className="text-right">
              <p className="text-xs text-[var(--tf-muted)]">
                New Status
              </p>

              <div className="mt-2">
                <Badge
                  variant={nextStatus ? "success" : "warning"}
                >
                  {nextStatus ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
          </div>

          {/* WARNING */}

          <div className="flex gap-3 rounded-xl border border-[var(--tf-border)] p-3">
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-[var(--tf-warning,var(--tf-muted))]"
            />

            <p className="text-xs leading-5 text-[var(--tf-muted)]">
              {nextStatus
                ? "This team will become active and can be included in active team operations."
                : "This team will become inactive. Its existing records and assignments will remain stored."}
            </p>
          </div>

        </div>

        {/* FOOTER */}

        <div className="flex justify-end gap-3 border-t border-[var(--tf-border)] p-5">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant={nextStatus ? "primary" : "danger"}
            onClick={handleConfirm}
            loading={loading}
            disabled={loading}
          >
            {nextStatus ? "Activate Team" : "Deactivate Team"}
          </Button>
        </div>

      </div>
    </div>
  );
}
