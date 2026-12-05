import { CalendarDays, Filter } from "lucide-react";

export default function AnalyticsFilters({
  period,
  days,
  onPeriodChange,
  onDaysChange,
}) {
  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-[var(--tf-primary)]" />
            <h3 className="font-semibold text-[var(--tf-text)]">
              Analytics Filters
            </h3>
          </div>

          <p className="mt-1 text-xs text-[var(--tf-muted)]">
            Choose the period and date range for task activity trends.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:flex">
          <label className="text-xs text-[var(--tf-muted)]">
            Period
            <select
              value={period}
              onChange={(event) => onPeriodChange(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-[var(--tf-primary)]"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>

          <label className="text-xs text-[var(--tf-muted)]">
            <span className="flex items-center gap-1">
              <CalendarDays size={13} />
              Date Range
            </span>

            <select
              value={days}
              onChange={(event) => onDaysChange(Number(event.target.value))}
              className="mt-1 block w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-[var(--tf-primary)]"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={180}>Last 180 days</option>
              <option value={365}>Last 365 days</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
