
export const REPORT_TABS = [
  { id: "overview", label: "Overview" },
  { id: "projects", label: "Projects" },
  { id: "tasks", label: "Tasks" },
  { id: "teams", label: "Teams" },
  { id: "members", label: "Members" },
  { id: "deadlines", label: "Deadlines" },
  { id: "trends", label: "Trends" },
];

export const STATUS_OPTIONS = [
  "todo",
  "in_progress",
  "review",
  "changes_requested",
  "completed",
  "cancelled",
  "planning",
  "on_hold",
];

export const PRIORITY_OPTIONS = [
  "low",
  "medium",
  "high",
  "urgent",
  "critical",
];

export const STATUS_VARIANTS = {
  completed: "success",
  in_progress: "info",
  review: "info",
  changes_requested: "warning",
  todo: "neutral",
  planning: "info",
  on_hold: "warning",
  cancelled: "danger",
  active: "success",
  pending: "neutral",
};

export const PRIORITY_VARIANTS = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "danger",
  critical: "danger",
};

export const EMPTY_OVERVIEW = {
  total_projects: 0,
  active_projects: 0,
  completed_projects: 0,
  overdue_projects: 0,
  total_tasks: 0,
  todo_tasks: 0,
  in_progress_tasks: 0,
  review_tasks: 0,
  changes_requested_tasks: 0,
  completed_tasks: 0,
  cancelled_tasks: 0,
  overdue_tasks: 0,
  completion_rate: 0,
};

export const INPUT_CLASS =
  "h-11 w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 text-sm text-[var(--tf-text)] outline-none placeholder:text-[var(--tf-muted)] transition focus:border-[var(--tf-primary)]";

export const PANEL_CLASS =
  "overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-sm";

export function getRows(data, keys = []) {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
}

export function formatLabel(value) {
  if (!value) return "—";

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatPercent(value) {
  return `${Number(value || 0).toFixed(1)}%`;
}

export function getErrorMessage(error) {
  return (
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    "Unable to load report data."
  );
}

export function makeDateFilters(
  startDate,
  endDate,
  status,
  priority,
  search
) {
  const filters = {};

  // Backend expects timezone-aware datetimes.
  if (startDate) {
    filters.start_date = `${startDate}T00:00:00+05:30`;
  }

  if (endDate) {
    filters.end_date = `${endDate}T23:59:59+05:30`;
  }

  if (status) filters.status = status;
  if (priority) filters.priority = priority;
  if (search.trim()) filters.search = search.trim();

  return filters;
}
