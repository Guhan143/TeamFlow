
import { useMemo } from "react";
import DataTable from "../../../components/ui/DataTable/DataTable";

const STATUS_STYLES = {
  completed: "bg-emerald-500/10 text-emerald-600",
  in_progress: "bg-sky-500/10 text-sky-600",
  review: "bg-amber-500/10 text-amber-600",
  changes_requested: "bg-orange-500/10 text-orange-600",
  todo: "bg-slate-500/10 text-slate-600",
  cancelled: "bg-red-500/10 text-red-600",
  planning: "bg-violet-500/10 text-violet-600",
  on_hold: "bg-amber-500/10 text-amber-600",
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatStatus = (value) => {
  if (!value) return "—";

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatPercentage = (value, digits = 0) =>
  `${Number(value || 0).toFixed(digits)}%`;

const Status = ({ value }) => (
  <span
    className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
      STATUS_STYLES[value] || "bg-slate-500/10 text-slate-600"
    }`}
  >
    {formatStatus(value)}
  </span>
);

const columns = {
  projects: [
    { key: "name", header: "Project", className: "font-medium" },
    {
      key: "team_names",
      header: "Teams",
      render: (value) =>
        Array.isArray(value) && value.length ? value.join(", ") : "—",
    },
    { key: "manager_name", header: "Manager" },
    {
      key: "status",
      header: "Status",
      render: (value) => <Status value={value} />,
    },
    {
      key: "priority",
      header: "Priority",
      render: (value) => formatStatus(value),
    },
    {
      key: "progress",
      header: "Progress",
      render: (value) => formatPercentage(value),
    },
    { key: "total_tasks", header: "Tasks" },
    { key: "completed_tasks", header: "Completed" },
    { key: "overdue_tasks", header: "Overdue" },
    {
      key: "deadline",
      header: "Deadline",
      render: (value) => formatDate(value),
    },
  ],

  tasks: [
    { key: "title", header: "Task", className: "font-medium" },
    { key: "project_name", header: "Project" },
    { key: "team_name", header: "Team" },
    {
      key: "assigned_member_names",
      header: "Assigned Members",
      render: (value) =>
        Array.isArray(value) && value.length
          ? value.join(", ")
          : "Unassigned",
    },
    {
      key: "status",
      header: "Status",
      render: (value) => <Status value={value} />,
    },
    {
      key: "priority",
      header: "Priority",
      render: (value) => formatStatus(value),
    },
    {
      key: "progress",
      header: "Progress",
      render: (value) => formatPercentage(value),
    },
    {
      key: "due_date",
      header: "Due Date",
      render: (value) => formatDate(value),
    },
    {
      key: "is_overdue",
      header: "Overdue",
      render: (value) =>
        value ? (
          <span className="font-medium text-red-500">Yes</span>
        ) : (
          <span className="text-[var(--tf-muted)]">No</span>
        ),
    },
  ],

  teams: [
    { key: "name", header: "Team", className: "font-medium" },
    { key: "manager_name", header: "Manager" },
    { key: "team_leader_name", header: "Team Leader" },
    { key: "total_members", header: "Members" },
    { key: "total_projects", header: "Projects" },
    { key: "total_tasks", header: "Tasks" },
    { key: "completed_tasks", header: "Completed" },
    { key: "pending_tasks", header: "Pending" },
    { key: "overdue_tasks", header: "Overdue" },
    {
      key: "completion_rate",
      header: "Completion",
      render: (value) => formatPercentage(value, 1),
    },
  ],

  members: [
    { key: "name", header: "Member", className: "font-medium" },
    { key: "total_tasks", header: "Total Tasks" },
    { key: "completed_tasks", header: "Completed" },
    { key: "todo_tasks", header: "To Do" },
    { key: "in_progress_tasks", header: "In Progress" },
    { key: "review_tasks", header: "In Review" },
    { key: "changes_requested_tasks", header: "Changes Requested" },
    { key: "overdue_tasks", header: "Overdue" },
    {
      key: "completion_rate",
      header: "Completion",
      render: (value) => formatPercentage(value, 1),
    },
  ],
};

const titles = {
  projects: "Project Report",
  tasks: "Task Report",
  teams: "Team Report",
  members: "Member Report",
};

const descriptions = {
  projects: "Project progress, priorities, teams and deadlines.",
  tasks: "Task assignments, statuses, progress and due dates.",
  teams: "Team workload, project allocation and completion.",
  members: "Member productivity, task distribution and completion.",
};

const rowIdFields = {
  projects: "project_id",
  tasks: "task_id",
  teams: "team_id",
  members: "member_id",
};

export default function ManagerReportTable({
  reportType,
  data = [],
  loading = false,
}) {
  const selectedColumns = useMemo(
    () => columns[reportType] || [],
    [reportType],
  );

  const getRowId = (row, index) => {
    const idField = rowIdFields[reportType];

    return row?.[idField] || index;
  };

  return (
    <DataTable
      columns={selectedColumns}
      data={data}
      loading={loading}
      getRowId={getRowId}
      minWidth="1050px"
      skeletonRows={5}
      emptyTitle={`No ${reportType || "report"} records found`}
      emptyDescription="There are no records matching the selected report filters."
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[var(--tf-text)]">
              {titles[reportType] || "Report"}
            </h3>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              {descriptions[reportType] || "Report details"}
            </p>
          </div>

          <span className="rounded-lg bg-[var(--tf-surface-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--tf-muted)]">
            {data.length.toLocaleString("en-IN")} records
          </span>
        </div>
      }
    />
  );
}
