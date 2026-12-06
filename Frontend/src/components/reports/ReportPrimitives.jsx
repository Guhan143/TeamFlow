
import {
  AlertTriangle,
  CheckCircle2,
  FileBarChart,
  Inbox,
} from "lucide-react";

import Badge from "../ui/Badge";
import ProgressBar from "../ui/ProgressBar";

import {
  STATUS_VARIANTS,
  PRIORITY_VARIANTS,
  formatLabel,
} from "../../utils/reportUtils";

export function StatusBadge({ value }) {
  const key = String(value || "").toLowerCase();

  return (
    <Badge variant={STATUS_VARIANTS[key] || "neutral"}>
      {formatLabel(value)}
    </Badge>
  );
}

export function PriorityBadge({ value }) {
  const key = String(value || "").toLowerCase();

  return (
    <Badge variant={PRIORITY_VARIANTS[key] || "neutral"}>
      {formatLabel(value)}
    </Badge>
  );
}

export function ProgressCell({ value }) {
  const progress = Math.min(100, Math.max(0, Number(value || 0)));

  return (
    <div className="min-w-[140px]">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-medium text-[var(--tf-muted)]">
          Progress
        </span>

        <span className="font-semibold tabular-nums text-[var(--tf-text)]">
          {progress.toFixed(0)}%
        </span>
      </div>

      <ProgressBar value={progress} />
    </div>
  );
}

export function DeadlineState({ overdue }) {
  return overdue ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-500">
      <AlertTriangle size={14} />
      Overdue
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
      <CheckCircle2 size={14} />
      On track
    </span>
  );
}

export function EmptyState({ message = "No records found." }) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center rounded-xl px-6 py-10 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)]">
        <Inbox size={25} className="text-[var(--tf-muted)]" />
      </div>

      <h3 className="text-sm font-semibold text-[var(--tf-text)]">
        Nothing to display
      </h3>

      <p className="mt-1.5 max-w-sm text-sm leading-6 text-[var(--tf-muted)]">
        {message}
      </p>

      <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-[var(--tf-muted)]">
        <FileBarChart size={14} />
        TeamFlow Reports
      </div>
    </div>
  );
}

export function ChipList({ items, emptyText, tone = "indigo" }) {
  const tones = {
    indigo:
      "border-indigo-500/15 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    sky: "border-sky-500/15 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  };

  if (!items?.length) {
    return (
      <span className="text-xs text-[var(--tf-muted)]">
        {emptyText}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((name, index) => (
        <span
          key={`${name}-${index}`}
          className={`inline-flex rounded-lg border px-2.5 py-1 text-xs font-medium ${
            tones[tone] || tones.indigo
          }`}
        >
          {name}
        </span>
      ))}
    </div>
  );
}
