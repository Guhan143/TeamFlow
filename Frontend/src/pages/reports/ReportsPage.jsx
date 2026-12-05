import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDownToLine,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileBarChart,
  Filter,
  Flag,
  FolderKanban,
  ListTodo,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import ProgressBar from "../../components/ui/ProgressBar";
import PageHeader from "../../components/common/PageHeader";

import { reportService } from "../../services/reportService";

// --------------------------------------------------
// Constants
// --------------------------------------------------

const REPORT_TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "tasks", label: "Tasks", icon: ListTodo },
  { id: "teams", label: "Teams", icon: Users },
  { id: "members", label: "Members", icon: Users },
  { id: "deadlines", label: "Deadlines", icon: CalendarDays },
  { id: "trends", label: "Trends", icon: Activity },
];

const STATUS_OPTIONS = [
  "todo",
  "in_progress",
  "review",
  "changes_requested",
  "completed",
  "cancelled",
  "planning",
  "on_hold",
];

const PRIORITY_OPTIONS = ["low", "medium", "high", "urgent", "critical"];

const STATUS_VARIANTS = {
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

const PRIORITY_VARIANTS = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "danger",
  critical: "danger",
};

const EMPTY_OVERVIEW = {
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

const inputClass =
  "h-11 w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 text-sm text-[var(--tf-text)] outline-none placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)]";

const panelClass =
  "overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-sm";

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function getRows(data, keys = []) {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
}

function formatLabel(value) {
  if (!value) return "—";

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatPercent(value) {
  return `${Number(value || 0).toFixed(1)}%`;
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    "Unable to load report data."
  );
}

function makeDateFilters(startDate, endDate, status, priority, search) {
  const filters = {};

  // Backend ReportFilter uses timezone-aware datetimes.
  if (startDate) filters.start_date = `${startDate}T00:00:00+05:30`;
  if (endDate) filters.end_date = `${endDate}T23:59:59+05:30`;

  if (status) filters.status = status;
  if (priority) filters.priority = priority;
  if (search.trim()) filters.search = search.trim();

  return filters;
}

// --------------------------------------------------
// Small UI pieces
// --------------------------------------------------

function StatCard({ title, value, hint, icon: Icon, iconBg, iconColor }) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--tf-muted)]">{title}</p>
          <p className="mt-2 text-3xl font-bold text-[var(--tf-text)]">
            {value ?? 0}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${iconBg}`}>
          <Icon size={22} className={iconColor} />
        </div>
      </div>

      <p className="mt-4 text-sm text-[var(--tf-muted)]">{hint}</p>
    </Card>
  );
}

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
        className={`${inputClass} appearance-none pl-9 pr-9`}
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

function StatusBadge({ value }) {
  const key = String(value || "").toLowerCase();

  return (
    <Badge variant={STATUS_VARIANTS[key] || "neutral"}>
      {formatLabel(value)}
    </Badge>
  );
}

function PriorityBadge({ value }) {
  const key = String(value || "").toLowerCase();

  return (
    <Badge variant={PRIORITY_VARIANTS[key] || "neutral"}>
      {formatLabel(value)}
    </Badge>
  );
}

function ProgressCell({ value }) {
  const progress = Math.min(100, Math.max(0, Number(value || 0)));

  return (
    <div className="min-w-[140px]">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-[var(--tf-muted)]">Progress</span>
        <span className="font-semibold text-[var(--tf-text)]">
          {progress.toFixed(0)}%
        </span>
      </div>

      <ProgressBar value={progress} />
    </div>
  );
}

function DeadlineState({ overdue }) {
  return overdue ? (
    <span className="inline-flex items-center gap-1.5 font-medium text-rose-500">
      <AlertTriangle size={15} />
      Overdue
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-500">
      <CheckCircle2 size={15} />
      On track
    </span>
  );
}

function EmptyState({ message = "No records found." }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3">
        <FileBarChart size={26} className="text-[var(--tf-primary)]" />
      </div>

      <p className="text-sm text-[var(--tf-muted)]">{message}</p>
    </div>
  );
}

function DataTable({ columns, rows, rowKey }) {
  if (!rows.length) return <EmptyState />;

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--tf-border)]">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="bg-[var(--tf-muted)]/10 text-xs uppercase tracking-wide text-[var(--tf-muted)]">
          <tr>
            {columns.map((column, index) => (
              <th
                key={column.key}
                className={`py-4 font-semibold ${
                  index === 0 ? "px-5" : "px-3"
                }`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-[var(--tf-border)]">
          {rows.map((row, rowIndex) => (
            <tr
              key={row[rowKey] || row.id || rowIndex}
              className="transition hover:bg-[var(--tf-primary)]/5"
            >
              {columns.map((column, index) => (
                <td
                  key={column.key}
                  className={`py-4 text-[var(--tf-text)] ${
                    index === 0 ? "px-5" : "px-3"
                  }`}
                >
                  {column.render ? column.render(row) : row[column.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ChipList({ items, emptyText, tone = "indigo" }) {
  const tones = {
    indigo: "bg-indigo-500/10 text-indigo-600",
    sky: "bg-sky-500/10 text-sky-600",
  };

  if (!items?.length) {
    return <span className="text-[var(--tf-muted)]">{emptyText}</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {items.map((name) => (
        <span
          key={name}
          className={`rounded-lg px-2 py-1 text-xs font-medium ${tones[tone]}`}
        >
          {name}
        </span>
      ))}
    </div>
  );
}

// --------------------------------------------------
// Report sections
// --------------------------------------------------

function OverviewSection({ overview }) {
  const taskStatus = [
    { label: "To Do", value: overview.todo_tasks },
    { label: "In Progress", value: overview.in_progress_tasks },
    { label: "In Review", value: overview.review_tasks },
    { label: "Changes Requested", value: overview.changes_requested_tasks },
    { label: "Completed", value: overview.completed_tasks },
    { label: "Cancelled", value: overview.cancelled_tasks },
  ];

  const projectSummary = [
    {
      label: "Total Projects",
      value: overview.total_projects,
      icon: FolderKanban,
      color: "text-indigo-500",
    },
    {
      label: "Active Projects",
      value: overview.active_projects,
      icon: Activity,
      color: "text-sky-500",
    },
    {
      label: "Completed Projects",
      value: overview.completed_projects,
      icon: CheckCircle2,
      color: "text-emerald-500",
    },
    {
      label: "Overdue Projects",
      value: overview.overdue_projects,
      icon: AlertCircle,
      color: "text-rose-500",
    },
  ];

  const maxValue = Math.max(1, ...taskStatus.map((item) => item.value || 0));
  const completion = Math.min(
    100,
    Math.max(0, Number(overview.completion_rate || 0))
  );

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      {/* Task status */}

      <div className="xl:col-span-2">
        <Card>
          <div className="mb-5">
            <h3 className="font-semibold text-[var(--tf-text)]">
              Task Status Summary
            </h3>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              Distribution of tasks by current status
            </p>
          </div>

          <div className="space-y-4">
            {taskStatus.map((item) => (
              <div key={item.label}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="text-[var(--tf-muted)]">{item.label}</span>

                  <span className="font-semibold text-[var(--tf-text)]">
                    {item.value || 0}
                  </span>
                </div>

                <ProgressBar
                  value={((item.value || 0) / maxValue) * 100}
                />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Project summary */}

      <Card>
        <div className="mb-5">
          <h3 className="font-semibold text-[var(--tf-text)]">
            Project Summary
          </h3>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Overall project health
          </p>
        </div>

        <div className="space-y-3">
          {projectSummary.map(({ label, value, icon: Icon, color }) => (
            <div
              key={label}
              className="flex items-center justify-between rounded-xl border border-[var(--tf-border)] px-4 py-3"
            >
              <span className="inline-flex items-center gap-2 text-sm text-[var(--tf-muted)]">
                <Icon size={16} className={color} />
                {label}
              </span>

              <span className="font-semibold text-[var(--tf-text)]">
                {value || 0}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="text-[var(--tf-muted)]">Task completion rate</span>

            <span className="font-bold text-[var(--tf-primary)]">
              {formatPercent(overview.completion_rate)}
            </span>
          </div>

          <ProgressBar value={completion} />
        </div>
      </Card>
    </div>
  );
}

function ProjectsSection({ rows }) {
  return (
    <DataTable
      rowKey="project_id"
      rows={rows}
      columns={[
        {
          key: "name",
          label: "Project",
          render: (row) => (
            <div>
              <p className="font-semibold">{row.name || "Untitled project"}</p>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Manager: {row.manager_name || "Unassigned"}
              </p>
            </div>
          ),
        },
        {
          key: "team_names",
          label: "Teams",
          render: (row) => (
            <ChipList items={row.team_names} emptyText="No teams" />
          ),
        },
        {
          key: "priority",
          label: "Priority",
          render: (row) => <PriorityBadge value={row.priority} />,
        },
        {
          key: "status",
          label: "Status",
          render: (row) => <StatusBadge value={row.status} />,
        },
        {
          key: "progress",
          label: "Progress",
          render: (row) => <ProgressCell value={row.progress} />,
        },
        { key: "total_tasks", label: "Tasks" },
        { key: "completed_tasks", label: "Done" },
        {
          key: "deadline",
          label: "Deadline",
          render: (row) => (
            <div>
              <p className="inline-flex items-center gap-2 font-medium">
                <CalendarDays size={15} className="text-[var(--tf-muted)]" />
                {formatDate(row.deadline)}
              </p>

              <div className="mt-1 text-xs">
                <DeadlineState overdue={row.is_overdue} />
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}

function TasksSection({ rows }) {
  return (
    <DataTable
      rowKey="task_id"
      rows={rows}
      columns={[
        {
          key: "title",
          label: "Task",
          render: (row) => (
            <div>
              <p className="font-semibold">{row.title || "Untitled task"}</p>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {row.project_name || "No project"}
              </p>
            </div>
          ),
        },
        {
          key: "team_name",
          label: "Team",
          render: (row) => row.team_name || "—",
        },
        {
          key: "assigned_member_names",
          label: "Assigned",
          render: (row) => (
            <ChipList
              items={row.assigned_member_names}
              emptyText="Unassigned"
              tone="sky"
            />
          ),
        },
        {
          key: "priority",
          label: "Priority",
          render: (row) => <PriorityBadge value={row.priority} />,
        },
        {
          key: "status",
          label: "Status",
          render: (row) => <StatusBadge value={row.status} />,
        },
        {
          key: "progress",
          label: "Progress",
          render: (row) => <ProgressCell value={row.progress} />,
        },
        {
          key: "due_date",
          label: "Due Date",
          render: (row) => (
            <div>
              <p className="inline-flex items-center gap-2 font-medium">
                <CalendarDays size={15} className="text-[var(--tf-muted)]" />
                {formatDate(row.due_date)}
              </p>

              <div className="mt-1 text-xs">
                <DeadlineState overdue={row.is_overdue} />
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}

function TeamsSection({ rows }) {
  return (
    <DataTable
      rowKey="team_id"
      rows={rows}
      columns={[
        {
          key: "name",
          label: "Team",
          render: (row) => (
            <div>
              <p className="font-semibold">{row.name || "Unnamed team"}</p>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Manager: {row.manager_name || "Unassigned"}
              </p>
            </div>
          ),
        },
        {
          key: "team_leader_name",
          label: "Team Leader",
          render: (row) => row.team_leader_name || "Unassigned",
        },
        {
          key: "total_members",
          label: "Members",
          render: (row) => (
            <span className="inline-flex items-center gap-2 text-[var(--tf-muted)]">
              <Users size={16} />
              {row.total_members ?? 0}
            </span>
          ),
        },
        { key: "total_projects", label: "Projects" },
        { key: "total_tasks", label: "Tasks" },
        { key: "completed_tasks", label: "Completed" },
        { key: "pending_tasks", label: "Pending" },
        {
          key: "overdue_tasks",
          label: "Overdue",
          render: (row) => (
            <span
              className={
                row.overdue_tasks > 0 ? "font-semibold text-rose-500" : ""
              }
            >
              {row.overdue_tasks ?? 0}
            </span>
          ),
        },
        {
          key: "completion_rate",
          label: "Completion",
          render: (row) => <ProgressCell value={row.completion_rate} />,
        },
      ]}
    />
  );
}

function MembersSection({ rows }) {
  return (
    <DataTable
      rowKey="member_id"
      rows={rows}
      columns={[
        {
          key: "name",
          label: "Member",
          render: (row) => (
            <span className="font-semibold">
              {row.name || "Unknown member"}
            </span>
          ),
        },
        {
          key: "designation_id",
          label: "Designation",
          render: (row) => formatLabel(row.designation_id),
        },
        { key: "total_tasks", label: "Tasks" },
        { key: "completed_tasks", label: "Completed" },
        { key: "todo_tasks", label: "To Do" },
        { key: "in_progress_tasks", label: "In Progress" },
        { key: "review_tasks", label: "In Review" },
        {
          key: "overdue_tasks",
          label: "Overdue",
          render: (row) => (
            <span
              className={
                row.overdue_tasks > 0 ? "font-semibold text-rose-500" : ""
              }
            >
              {row.overdue_tasks ?? 0}
            </span>
          ),
        },
        {
          key: "completion_rate",
          label: "Completion",
          render: (row) => <ProgressCell value={row.completion_rate} />,
        },
      ]}
    />
  );
}

function DeadlinesSection({ data }) {
  const groups = [
    {
      title: "Overdue Tasks",
      rows: getRows(data?.overdue_tasks),
      field: "title",
      type: "task",
      icon: AlertTriangle,
      iconBg: "bg-rose-500/10",
      iconColor: "text-rose-500",
    },
    {
      title: "Upcoming Tasks",
      rows: getRows(data?.upcoming_tasks),
      field: "title",
      type: "task",
      icon: Clock3,
      iconBg: "bg-amber-500/10",
      iconColor: "text-amber-500",
    },
    {
      title: "Overdue Projects",
      rows: getRows(data?.overdue_projects),
      field: "project_name",
      type: "project",
      icon: AlertTriangle,
      iconBg: "bg-rose-500/10",
      iconColor: "text-rose-500",
    },
    {
      title: "Upcoming Projects",
      rows: getRows(data?.upcoming_projects),
      field: "project_name",
      type: "project",
      icon: CalendarDays,
      iconBg: "bg-emerald-500/10",
      iconColor: "text-emerald-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {groups.map((group) => {
        const Icon = group.icon;

        return (
          <div key={group.title} className={panelClass}>
            <div className="flex items-center gap-3 border-b border-[var(--tf-border)] p-4">
              <div className={`rounded-xl p-2.5 ${group.iconBg}`}>
                <Icon size={18} className={group.iconColor} />
              </div>

              <div className="flex-1">
                <h3 className="font-semibold text-[var(--tf-text)]">
                  {group.title}
                </h3>

                <p className="text-xs text-[var(--tf-muted)]">
                  {group.rows.length} records
                </p>
              </div>
            </div>

            {group.rows.length ? (
              <div className="max-h-[420px] divide-y divide-[var(--tf-border)] overflow-y-auto">
                {group.rows.map((row, index) => (
                  <div
                    key={row.task_id || row.project_id || index}
                    className="space-y-2 p-4 transition hover:bg-[var(--tf-primary)]/5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                        {row[group.field] || "Untitled"}
                      </p>

                      <StatusBadge value={row.status || "pending"} />
                    </div>

                    <div className="space-y-1 text-xs text-[var(--tf-muted)]">
                      {group.type === "task" && (
                        <>
                          <p>
                            Project: {row.project_name || "Unknown project"}
                          </p>
                          <p>Team: {row.team_name || "Unknown team"}</p>
                          <p>
                            Members:{" "}
                            {(row.assigned_member_names || []).join(", ") ||
                              "Unassigned"}
                          </p>
                        </>
                      )}

                      {group.type === "project" && (
                        <p>
                          Teams:{" "}
                          {(row.team_names || []).join(", ") || "No teams"}
                        </p>
                      )}

                      <p className="inline-flex items-center gap-1.5 font-medium text-[var(--tf-text)]">
                        <CalendarDays size={13} />
                        {formatDate(row.due_date || row.deadline)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState message="No records in this category." />
            )}
          </div>
        );
      })}
    </div>
  );
}

function TrendsSection({ data }) {
  const rows = getRows(data, ["data", "trends", "items"]);

  if (!rows.length) return <EmptyState message="No trend data available." />;

  return (
    <Card>
      <div className="mb-5">
        <h3 className="font-semibold text-[var(--tf-text)]">
          Task Productivity Trends
        </h3>

        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Tasks created compared with tasks completed
        </p>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows}>
            <CartesianGrid stroke="var(--tf-border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="label"
              tickFormatter={(value) => value || ""}
              stroke="var(--tf-muted)"
            />
            <YAxis stroke="var(--tf-muted)" allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="created_tasks"
              name="Created"
              stroke="#6366F1"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="completed_tasks"
              name="Completed"
              stroke="#10B981"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

// --------------------------------------------------
// Reports Page
// --------------------------------------------------

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [overview, setOverview] = useState(EMPTY_OVERVIEW);
  const [reportData, setReportData] = useState([]);
  const [deadlineData, setDeadlineData] = useState(null);
  const [trendData, setTrendData] = useState([]);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(true);

  const filters = useMemo(
    () => makeDateFilters(startDate, endDate, status, priority, search),
    [startDate, endDate, status, priority, search]
  );

  const hasFilters = Boolean(
    startDate || endDate || status || priority || search
  );

  // ------------------------------------------------
  // Load report
  // ------------------------------------------------

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const overviewPromise = reportService.getOverview(filters);
      let dataPromise;

      switch (activeTab) {
        case "projects":
          dataPromise = reportService.getProjects(filters);
          break;
        case "tasks":
          dataPromise = reportService.getTasks(filters);
          break;
        case "teams":
          dataPromise = reportService.getTeams(filters);
          break;
        case "members":
          dataPromise = reportService.getMembers(filters);
          break;
        case "deadlines":
          dataPromise = reportService.getDeadlines(filters);
          break;
        case "trends":
          dataPromise = reportService.getTrends(filters);
          break;
        default:
          dataPromise = Promise.resolve(null);
      }

      const [overviewResult, dataResult] = await Promise.all([
        overviewPromise,
        dataPromise,
      ]);

      setOverview({ ...EMPTY_OVERVIEW, ...(overviewResult || {}) });

      if (activeTab === "deadlines") {
        setDeadlineData(dataResult);
        setReportData([]);
      } else if (activeTab === "trends") {
        setTrendData(getRows(dataResult, ["data", "trends", "items"]));
        setReportData([]);
      } else {
        setReportData(
          getRows(dataResult, [
            "projects",
            "tasks",
            "teams",
            "members",
            "items",
            "data",
          ])
        );
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setReportData([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, filters]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  // ------------------------------------------------
  // Handlers
  // ------------------------------------------------

  const clearFilters = () => {
    setStartDate("");
    setEndDate("");
    setStatus("");
    setPriority("");
    setSearch("");
  };

  const handleExport = async () => {
    const exportTypes = {
      projects: "projects",
      tasks: "tasks",
      teams: "teams",
      members: "members",
      deadlines: "deadlines",
    };

    const reportType = exportTypes[activeTab];

    if (!reportType) {
      setError(
        "CSV export is available for project, task, team, member and deadline reports."
      );
      return;
    }

    setExporting(true);
    setError("");

    try {
      const response = await reportService.exportReport(reportType, filters);
      const blob = new Blob([response.data], {
        type: "text/csv;charset=utf-8;",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `teamflow-${reportType}-report.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const tabTitle = REPORT_TABS.find((tab) => tab.id === activeTab)?.label;

  const recordCount =
    activeTab === "overview"
      ? "Summary"
      : activeTab === "deadlines"
        ? "Deadline records"
        : `${activeTab === "trends" ? trendData.length : reportData.length} records`;

  // ------------------------------------------------
  // Render
  // ------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Page Header */}

      <PageHeader
        title="Reports"
        description="Detailed project, task and team performance reports."
        icon={FileBarChart}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowFilters((value) => !value)}
            >
              <Filter size={16} />
              Filters
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={loadReport}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </Button>

            <Button
              type="button"
              variant="primary"
              onClick={handleExport}
              disabled={exporting || loading}
            >
              {exporting ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <ArrowDownToLine size={16} />
              )}
              Export CSV
            </Button>
          </>
        }
      />

      {/* Headline stats */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Projects"
          value={overview.total_projects}
          hint={`${overview.active_projects || 0} currently active`}
          icon={FolderKanban}
          iconBg="bg-indigo-500/10"
          iconColor="text-indigo-500"
        />

        <StatCard
          title="Total Tasks"
          value={overview.total_tasks}
          hint={`${overview.in_progress_tasks || 0} in progress`}
          icon={ListTodo}
          iconBg="bg-sky-500/10"
          iconColor="text-sky-500"
        />

        <StatCard
          title="Completed Tasks"
          value={overview.completed_tasks}
          hint={`${formatPercent(overview.completion_rate)} completion rate`}
          icon={CheckCircle2}
          iconBg="bg-emerald-500/10"
          iconColor="text-emerald-500"
        />

        <StatCard
          title="Overdue Tasks"
          value={overview.overdue_tasks}
          hint={`${overview.overdue_projects || 0} overdue projects`}
          icon={AlertTriangle}
          iconBg="bg-rose-500/10"
          iconColor="text-rose-500"
        />
      </div>

      {/* Report tabs */}

      <Card>
        <div className="flex gap-2 overflow-x-auto">
          {REPORT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[var(--tf-primary)] text-white shadow-sm"
                    : "text-[var(--tf-muted)] hover:bg-[var(--tf-primary)]/10 hover:text-[var(--tf-primary)]"
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Filters */}

      {showFilters && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[var(--tf-text)]">
              <Filter size={18} />
              <h2 className="font-semibold">Filters</h2>

              <span className="text-sm font-normal text-[var(--tf-muted)]">
                · {tabTitle}
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearFilters}
              disabled={!hasFilters}
            >
              <RotateCcw size={14} />
              Reset
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div>
              <label
                htmlFor="report-from"
                className="mb-1.5 block text-xs font-medium text-[var(--tf-muted)]"
              >
                From date
              </label>

              <input
                id="report-from"
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(event) => setStartDate(event.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="report-to"
                className="mb-1.5 block text-xs font-medium text-[var(--tf-muted)]"
              >
                To date
              </label>

              <input
                id="report-to"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--tf-muted)]">
                Status
              </span>

              <FilterSelect
                icon={Filter}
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
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--tf-muted)]">
                Priority
              </span>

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
            </div>

            <div>
              <label
                htmlFor="report-search"
                className="mb-1.5 block text-xs font-medium text-[var(--tf-muted)]"
              >
                Search
              </label>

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
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[var(--tf-danger)]/20 bg-[var(--tf-danger)]/5 p-4"
        >
          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0 text-[var(--tf-danger)]"
          />

          <p className="flex-1 text-sm font-medium text-[var(--tf-danger)]">
            {error}
          </p>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </Button>
        </div>
      )}

      {/* Report content */}

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--tf-text)]">
              {tabTitle} Report
            </h2>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              Generated from your TeamFlow workspace data
            </p>
          </div>

          {!loading && <Badge variant="neutral">{recordCount}</Badge>}
        </div>

        {loading ? (
          <Card>
            <div className="flex min-h-64 flex-col items-center justify-center gap-3">
              <LoaderCircle
                size={30}
                className="animate-spin text-[var(--tf-primary)]"
              />

              <p className="text-sm text-[var(--tf-muted)]">
                Loading {tabTitle?.toLowerCase()} report...
              </p>
            </div>
          </Card>
        ) : (
          <>
            {activeTab === "overview" && (
              <OverviewSection overview={overview} />
            )}

            {activeTab === "projects" && (
              <Card>
                <ProjectsSection rows={reportData} />
              </Card>
            )}

            {activeTab === "tasks" && (
              <Card>
                <TasksSection rows={reportData} />
              </Card>
            )}

            {activeTab === "teams" && (
              <Card>
                <TeamsSection rows={reportData} />
              </Card>
            )}

            {activeTab === "members" && (
              <Card>
                <MembersSection rows={reportData} />
              </Card>
            )}

            {activeTab === "deadlines" && (
              <DeadlinesSection data={deadlineData} />
            )}

            {activeTab === "trends" && <TrendsSection data={trendData} />}
          </>
        )}
      </div>

      <p className="text-xs text-[var(--tf-muted)]">
        Reports are generated using the data and permissions available to your
        account.
      </p>
    </div>
  );
}