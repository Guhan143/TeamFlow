
import {
  Search,
  Filter,
  ChevronDown,
  RotateCcw,
} from "lucide-react";

import Input from "../ui/Input";
import Button from "../ui/Button";

export default function TeamFilters({
  search,
  setSearch,
  status,
  setStatus,
  onReset,
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">

      {/* SEARCH */}
      <div className="relative w-full flex-1">
        <Search
          size={17}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
        />

        <Input
          id="team-search"
          type="text"
          placeholder="Search teams by name or description..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-10 pl-10"
          aria-label="Search teams"
        />
      </div>

      {/* STATUS FILTER */}
      <div className="relative w-full lg:w-48">
        <Filter
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
        />

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter teams by status"
          className="h-10 w-full appearance-none rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] py-2 pl-10 pr-9 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10"
        >
          <option value="all">All Status</option>
          <option value="active">Active Teams</option>
          <option value="inactive">Inactive Teams</option>
        </select>

        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
        />
      </div>

      {/* RESET FILTERS */}
      <Button
        type="button"
        variant="outline"
        size="md"
        onClick={onReset}
        className="h-10 shrink-0"
      >
        <RotateCcw size={15} />
        Reset
      </Button>

    </div>
  );
}
