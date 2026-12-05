
import { Search, Filter, RotateCcw, ChevronDown } from "lucide-react";
import Button from "../ui/Button";

const selectClass =
  "w-full appearance-none rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] py-2.5 pl-9 pr-9 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)] sm:w-44";

export default function UsersFilters({
  search,
  setSearch,
  role,
  setRole,
  status,
  setStatus,
  onReset,
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="relative min-w-0 flex-1">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or email..."
          aria-label="Search users"
          className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)]"
        />
      </div>

      <div className="relative">
        <Filter
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          aria-label="Filter by role"
          className={selectClass}
        >
          <option value="">All Roles</option>
          <option value="team_manager">Team Manager</option>
          <option value="team_leader">Team Leader</option>
          <option value="member">Member</option>
        </select>
        <ChevronDown
          size={15}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
        />
      </div>

      <div className="relative">
        <Filter
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
          className={selectClass}
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <ChevronDown
          size={15}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
        />
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={onReset}
        className="shrink-0"
      >
        <RotateCcw size={15} />
        Reset
      </Button>
    </div>
  );
}
