import { Search, RotateCcw } from "lucide-react";

const inputClass =
  "w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-[var(--tf-primary)]";

export default function TaskFilters({ filters, onChange, onReset }) {
  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
          />
          <input
            className={`${inputClass} pl-9`}
            placeholder="Search tasks..."
            value={filters.search}
            onChange={(e) => onChange("search", e.target.value)}
          />
        </div>

        <select
          className={inputClass}
          value={filters.status}
          onChange={(e) => onChange("status", e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="review">In Review</option>
          <option value="changes_requested">Changes Requested</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          className={inputClass}
          value={filters.priority}
          onChange={(e) => onChange("priority", e.target.value)}
        >
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>

        <button
          type="button"
          onClick={onReset}
          className="flex items-center justify-center gap-2 rounded-lg border border-[var(--tf-border)] px-4 py-2.5 text-sm text-[var(--tf-text)] hover:bg-[var(--tf-surface-secondary)]"
        >
          <RotateCcw size={16} />
          Reset filters
        </button>
      </div>
    </div>
  );
}
