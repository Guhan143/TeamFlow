
import { Archive, X, AlertTriangle, Boxes } from "lucide-react";

import Card from "../ui/Card";
import Button from "../ui/Button";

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

  const handleClose = () => {
    if (!loading) {
      onClose?.();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <Card
        padding="lg"
        className="w-full max-w-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="allocation-release-title"
      >
        <div className="flex items-start justify-between">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-xl"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--tf-primary) 12%, transparent)",
              color: "var(--tf-primary)",
            }}
          >
            <Archive size={24} />
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleClose}
            disabled={loading}
            aria-label="Close release modal"
          >
            <X size={19} />
          </Button>
        </div>

        <h2
          id="allocation-release-title"
          className="mt-5 text-xl font-bold text-[var(--tf-text)]"
        >
          Release Allocation?
        </h2>

        <p className="mt-2 text-sm leading-6 text-[var(--tf-muted)]">
          Are you sure you want to release this allocation?
          The allocation record will remain available in the
          system for historical tracking.
        </p>

        <div
          className="mt-5 rounded-xl border p-4"
          style={{
            borderColor: "var(--tf-border)",
            backgroundColor: "var(--tf-surface-secondary)",
          }}
        >
          <div className="flex items-center gap-2 text-[var(--tf-primary)]">
            <Boxes size={17} />
            <p className="text-xs font-semibold">
              Allocation Reference
            </p>
          </div>

          <p className="mt-2 break-words text-lg font-bold text-[var(--tf-text)]">
            {allocationReference}
          </p>
        </div>

        <div
          className="mt-4 flex items-start gap-2 rounded-lg p-3 text-xs leading-5"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--tf-danger) 8%, transparent)",
            color: "var(--tf-danger)",
          }}
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />

          <span>
            Releasing this allocation will not remove members from their team.
          </span>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={loading}
          >
            Cancel
          </Button>

          <Button
            variant="danger"
            onClick={onConfirm}
            loading={loading}
            disabled={loading}
          >
            <Archive size={16} className="mr-2" />
            Confirm Release
          </Button>
        </div>
      </Card>
    </div>
  );
}
