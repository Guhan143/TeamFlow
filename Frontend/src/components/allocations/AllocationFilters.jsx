
import { Search, Filter, RotateCcw, ChevronDown } from "lucide-react";

export default function AllocationFilters({
  search,
  setSearch,
  status,
  setStatus,
  onReset,
}) {
  const hasFilters = search || status !== "all";

  const inputStyle = {
    backgroundColor: "var(--tf-surface-secondary)",
    borderColor: "var(--tf-border)",
    color: "var(--tf-text)",
  };

  return (
    <div
      className="rounded-xl border p-4"
      style={{
        backgroundColor: "var(--tf-surface)",
        borderColor: "var(--tf-border)",
      }}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">

        {/* Search */}

        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: "var(--tf-muted)" }}
          />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search allocation, project or team..."
            className="w-full rounded-lg border py-2.5 pl-10 pr-4 text-sm outline-none transition focus:ring-2 focus:ring-indigo-500/20"
            style={inputStyle}
          />
        </div>

        {/* Filters */}

        <div className="flex flex-wrap items-center gap-2">

          {/* Status */}

          <div className="relative">
            <Filter
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--tf-muted)" }}
            />

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full appearance-none rounded-lg border py-2.5 pl-9 pr-9 text-sm outline-none transition focus:ring-2 focus:ring-indigo-500/20"
              style={inputStyle}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="released">Released</option>
            </select>

            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--tf-muted)" }}
            />
          </div>

          {/* Reset */}

          <button
            type="button"
            onClick={onReset}
            disabled={!hasFilters}
            className="flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundColor: "var(--tf-surface)",
              borderColor: "var(--tf-border)",
              color: "var(--tf-text)",
            }}
          >
            <RotateCcw size={15} />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
