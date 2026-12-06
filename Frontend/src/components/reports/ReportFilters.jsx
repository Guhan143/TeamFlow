
import {
  Activity,
  ChevronDown,
  Filter,
  Flag,
  RotateCcw,
  Search,
  CalendarDays,
} from "lucide-react";

import Button from "../ui/Button";

import {
  INPUT_CLASS,
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  formatLabel,
} from "../../utils/reportUtils";

function FilterSelect({ icon: Icon, value, onChange, label, children }) {
  return (
    <div className="relative">
      <Icon
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
      />

      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${INPUT_CLASS} h-11 appearance-none pl-9 pr-9 transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10`}
      >
        {children}
      </select>

      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
      />
    </div>
  );
}

function FilterField({ label, children }) {
  return (
    <div className="min-w-0 space-y-2">
      <label className="block text-xs font-semibold tracking-wide text-[var(--tf-muted)]">
        {label}
      </label>
      {children}
    </div>
  );
}

export default function ReportFilters({
  startDate,
  endDate,
  status,
  priority,
  search,
  setStartDate,
  setEndDate,
  setStatus,
  setPriority,
  setSearch,
  onReset,
  activeTab,
}) {
  const hasFilters = Boolean(
    startDate || endDate || status || priority || search
  );

  const tabLabel =
    activeTab.charAt(0).toUpperCase() + activeTab.slice(1);

  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--tf-border)] px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10">
            <Filter size={18} className="text-[var(--tf-primary)]" />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-[var(--tf-text)]">
              Filter Reports
            </h2>
            <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
              Refine your {tabLabel.toLowerCase()} report results
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReset}
          disabled={!hasFilters}
        >
          <RotateCcw size={14} />
          Reset filters
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-5 sm:p-6">
        <FilterField label="FROM DATE">
          <div className="relative">
            <CalendarDays
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
            />
            <input
              id="report-from"
              aria-label="From date"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
              className={`${INPUT_CLASS} h-11 pl-9 transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10`}
            />
          </div>
        </FilterField>

        <FilterField label="TO DATE">
          <div className="relative">
            <CalendarDays
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
            />
            <input
              id="report-to"
              aria-label="To date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
              className={`${INPUT_CLASS} h-11 pl-9 transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10`}
            />
          </div>
        </FilterField>

        <FilterField label="STATUS">
          <FilterSelect
            icon={Activity}
            label="Status"
            value={status}
            onChange={setStatus}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {formatLabel(item)}
              </option>
            ))}
          </FilterSelect>
        </FilterField>

        <FilterField label="PRIORITY">
          <FilterSelect
            icon={Flag}
            label="Priority"
            value={priority}
            onChange={setPriority}
          >
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {formatLabel(item)}
              </option>
            ))}
          </FilterSelect>
        </FilterField>

        <FilterField label="SEARCH">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
            />
            <input
              id="report-search"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reports..."
              className={`${INPUT_CLASS} h-11 pl-9 transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10`}
            />
          </div>
        </FilterField>
      </div>
    </section>
  );
}
