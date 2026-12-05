
import { Archive, X, AlertTriangle, Boxes } from "lucide-react";

export default function AllocationReleaseModal({
  open,
  allocation,
  onClose,
  onConfirm,
  loading = false,
}) {
  if (!open || !allocation) return null;

  const allocationReference =
    allocation.allocation_number || "Reference pending";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div
        className="w-full max-w-md rounded-2xl p-6 shadow-2xl"
        style={{
          backgroundColor: "var(--tf-surface)",
          color: "var(--tf-text)",
          border: "1px solid var(--tf-border)",
        }}
      >
        {/* Header */}

        <div className="flex items-start justify-between">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-xl"
            style={{
              backgroundColor: "color-mix(in srgb, var(--tf-primary) 12%, transparent)",
              color: "var(--tf-primary)",
            }}
          >
            <Archive size={24} />
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close release modal"
            className="rounded-lg p-2 transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
            style={{ color: "var(--tf-muted)" }}
          >
            <X size={19} />
          </button>
        </div>

        {/* Title */}

        <h2
          className="mt-5 text-xl font-bold"
          style={{ color: "var(--tf-text)" }}
        >
          Release Allocation?
        </h2>

        <p
          className="mt-2 text-sm leading-6"
          style={{ color: "var(--tf-muted)" }}
        >
          Are you sure you want to release this allocation?
          The allocation record will remain available in the
          system for historical tracking.
        </p>

        {/* Allocation Reference */}

        <div
          className="mt-5 rounded-xl border p-4"
          style={{
            borderColor: "var(--tf-border)",
            backgroundColor: "var(--tf-surface-secondary)",
          }}
        >
          <div
            className="flex items-center gap-2"
            style={{ color: "var(--tf-primary)" }}
          >
            <Boxes size={17} />

            <p className="text-xs font-semibold">
              Allocation Reference
            </p>
          </div>

          <p
            className="mt-2 text-lg font-bold"
            style={{ color: "var(--tf-text)" }}
          >
            {allocationReference}
          </p>
        </div>

        {/* Warning */}

        <div
          className="mt-4 flex items-start gap-2 rounded-lg p-3 text-xs leading-5"
          style={{
            backgroundColor: "color-mix(in srgb, var(--tf-danger) 8%, transparent)",
            color: "var(--tf-danger)",
          }}
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />

          <span>
            Releasing this allocation will not remove members from their team.
          </span>
        </div>

        {/* Actions */}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border px-4 py-2.5 text-sm font-medium transition disabled:opacity-50"
            style={{
              borderColor: "var(--tf-border)",
              backgroundColor: "var(--tf-surface)",
              color: "var(--tf-text)",
            }}
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ backgroundColor: "var(--tf-danger)" }}
          >
            <Archive size={16} />

            {loading ? "Releasing..." : "Confirm Release"}
          </button>
        </div>
      </div>
    </div>
  );
}
