
import {
  Plus,
  RefreshCw,
  Boxes,
} from "lucide-react";

export default function AllocationHeader({
  onCreate,
  onRefresh,
  loading = false,
  canManage = false,
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

      {/* Page Heading */}

      <div className="flex items-center gap-3">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: "color-mix(in srgb, var(--tf-primary) 12%, transparent)",
            color: "var(--tf-primary)",
          }}
        >
          <Boxes size={25} />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Allocation Records
          </h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage resource assignments across projects and teams.
          </p>
        </div>
      </div>

      {/* Actions */}

      <div className="flex items-center gap-2">

        {/* Refresh */}

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            borderColor: "var(--tf-border)",
            backgroundColor: "var(--tf-surface)",
            color: "var(--tf-text)",
          }}
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />

          {loading ? "Refreshing..." : "Refresh"}
        </button>

        {/* New Allocation */}

        {canManage && (
          <button
            type="button"
            onClick={onCreate}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              backgroundColor: "var(--tf-primary)",
            }}
          >
            <Plus size={18} strokeWidth={2.5} />
            New Allocation
          </button>
        )}
      </div>
    </div>
  );
}
