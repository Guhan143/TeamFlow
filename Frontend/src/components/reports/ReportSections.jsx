
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FolderKanban,
  Users,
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

import Card from "../ui/Card";
import ProgressBar from "../ui/ProgressBar";
import ReportTable from "./ReportTable";

import {
  DeadlineState,
  EmptyState,
  PriorityBadge,
  ProgressCell,
  StatusBadge,
  ChipList,
} from "./ReportPrimitives";

import {
  PANEL_CLASS,
  formatDate,
  formatLabel,
  formatPercent,
  getRows,
} from "../../utils/reportUtils";

function SectionHeading({ title, description }) {
  return (
    <div className="mb-5">
      <h3 className="text-sm font-semibold text-[var(--tf-text)]">
        {title}
      </h3>
      <p className="mt-1 text-xs leading-5 text-[var(--tf-muted)]">
        {description}
      </p>
    </div>
  );
}

function SummaryRow({ label, value, icon: Icon, color }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3 transition-colors hover:bg-[var(--tf-surface-secondary)]/60">
      <span className="inline-flex items-center gap-2.5 text-sm text-[var(--tf-muted)]">
        <Icon size={16} className={color} />
        {label}
      </span>
      <span className="text-sm font-bold tabular-nums text-[var(--tf-text)]">
        {value || 0}
      </span>
    </div>
  );
}

// --------------------------------------------------
// Overview
// --------------------------------------------------

export function OverviewSection({ overview }) {
  const taskStatus = [
    { label: "To Do", value: overview.todo_tasks },
    { label: "In Progress", value: overview.in_progress_tasks },
    { label: "In Review", value: overview.review_tasks },
    {
      label: "Changes Requested",
      value: overview.changes_requested_tasks,
    },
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

  const maxValue = Math.max(
    1,
    ...taskStatus.map((item) => item.value || 0)
  );

  const completion = Math.min(
    100,
    Math.max(0, Number(overview.completion_rate || 0))
  );

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <div className="xl:col-span-2">
        <Card>
          <SectionHeading
            title="Task Status Summary"
            description="Distribution of tasks by their current workflow status."
          />

          <div className="space-y-5">
            {taskStatus.map((item) => {
              const count = item.value || 0;
              const percentage = (count / maxValue) * 100;

              return (
                <div key={item.label}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-[var(--tf-muted)]">
                      {item.label}
                    </span>
                    <span className="font-semibold tabular-nums text-[var(--tf-text)]">
                      {count.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <ProgressBar value={percentage} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card>
        <SectionHeading
          title="Project Summary"
          description="A snapshot of overall project health."
        />

        <div className="space-y-2.5">
          {projectSummary.map((item) => (
            <SummaryRow key={item.label} {...item} />
          ))}
        </div>

        <div className="mt-6 border-t border-[var(--tf-border)] pt-5">
          <div className="mb-2 flex items-center justify-between gap-3 text-sm">
            <span className="font-medium text-[var(--tf-muted)]">
              Task completion rate
            </span>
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

// --------------------------------------------------
// Projects
// --------------------------------------------------

export function ProjectsSection({ rows }) {
  return (
    <ReportTable
      rowKey="project_id"
      rows={rows}
      columns={[
        {
          key: "name",
          label: "Project",
          render: (row) => (
            <div className="min-w-[150px]">
              <p className="font-semibold text-[var(--tf-text)]">
                {row.name || "Untitled project"}
              </p>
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
            <div className="min-w-[135px]">
              <p className="inline-flex items-center gap-2 font-medium">
                <CalendarDays size={14} className="text-[var(--tf-muted)]" />
                {formatDate(row.deadline)}
              </p>
              <div className="mt-1.5">
                <DeadlineState overdue={row.is_overdue} />
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}

// --------------------------------------------------
// Tasks
// --------------------------------------------------

export function TasksSection({ rows }) {
  return (
    <ReportTable
      rowKey="task_id"
      rows={rows}
      columns={[
        {
          key: "title",
          label: "Task",
          render: (row) => (
            <div className="min-w-[160px]">
              <p className="font-semibold text-[var(--tf-text)]">
                {row.title || "Untitled task"}
              </p>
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
            <div className="min-w-[135px]">
              <p className="inline-flex items-center gap-2 font-medium">
                <CalendarDays size={14} className="text-[var(--tf-muted)]" />
                {formatDate(row.due_date)}
              </p>
              <div className="mt-1.5">
                <DeadlineState overdue={row.is_overdue} />
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}

// --------------------------------------------------
// Teams
// --------------------------------------------------

export function TeamsSection({ rows }) {
  return (
    <ReportTable
      rowKey="team_id"
      rows={rows}
      columns={[
        {
          key: "name",
          label: "Team",
          render: (row) => (
            <div className="min-w-[140px]">
              <p className="font-semibold text-[var(--tf-text)]">
                {row.name || "Unnamed team"}
              </p>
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
              <Users size={15} />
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
                row.overdue_tasks > 0
                  ? "font-semibold text-rose-500"
                  : "text-[var(--tf-muted)]"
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

// --------------------------------------------------
// Members
// --------------------------------------------------

export function MembersSection({ rows }) {
  return (
    <ReportTable
      rowKey="member_id"
      rows={rows}
      columns={[
        {
          key: "name",
          label: "Member",
          render: (row) => (
            <span className="font-semibold text-[var(--tf-text)]">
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
                row.overdue_tasks > 0
                  ? "font-semibold text-rose-500"
                  : "text-[var(--tf-muted)]"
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

// --------------------------------------------------
// Deadlines
// --------------------------------------------------

export function DeadlinesSection({ data }) {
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
          <div
            key={group.title}
            className={`${PANEL_CLASS} overflow-hidden rounded-2xl shadow-sm`}
          >
            <div className="flex items-center gap-3 border-b border-[var(--tf-border)] px-5 py-4">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${group.iconBg}`}>
                <Icon size={18} className={group.iconColor} />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-[var(--tf-text)]">
                  {group.title}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
                  {group.rows.length} records
                </p>
              </div>
            </div>

            {group.rows.length ? (
              <div className="max-h-[420px] divide-y divide-[var(--tf-border)] overflow-y-auto">
                {group.rows.map((row, index) => (
                  <div
                    key={row.task_id || row.project_id || index}
                    className="space-y-3 p-5 transition-colors hover:bg-[var(--tf-surface-secondary)]/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 break-words text-sm font-semibold text-[var(--tf-text)]">
                        {row[group.field] || "Untitled"}
                      </p>
                      <StatusBadge value={row.status || "pending"} />
                    </div>

                    <div className="space-y-2 text-xs leading-5 text-[var(--tf-muted)]">
                      {group.type === "task" && (
                        <>
                          <p>
                            Project: {row.project_name || "Unknown project"}
                          </p>
                          <p>
                            Team: {row.team_name || "Unknown team"}
                          </p>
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

                      <p className="inline-flex items-center gap-2 border-t border-[var(--tf-border)] pt-3 font-semibold text-[var(--tf-text)]">
                        <CalendarDays size={14} className="text-[var(--tf-muted)]" />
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

// --------------------------------------------------
// Trends
// --------------------------------------------------

export function TrendsSection({ data }) {
  const rows = getRows(data, ["data", "trends", "items"]);

  if (!rows.length) {
    return <EmptyState message="No trend data available." />;
  }

  return (
    <Card>
      <SectionHeading
        title="Task Productivity Trends"
        description="Compare the number of tasks created with tasks completed over time."
      />

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={rows}
            margin={{ top: 10, right: 12, left: -15, bottom: 0 }}
          >
            <CartesianGrid
              stroke="var(--tf-border)"
              strokeDasharray="4 4"
              vertical={false}
            />

            <XAxis
              dataKey="label"
              tickFormatter={(value) => value || ""}
              stroke="var(--tf-muted)"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12 }}
              dy={8}
            />

            <YAxis
              stroke="var(--tf-muted)"
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12 }}
            />

            <Tooltip
              contentStyle={{
                background: "var(--tf-surface)",
                border: "1px solid var(--tf-border)",
                borderRadius: "12px",
                color: "var(--tf-text)",
                boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
              }}
              labelStyle={{
                color: "var(--tf-text)",
                fontWeight: 600,
                marginBottom: 6,
              }}
            />

            <Legend
              verticalAlign="top"
              align="right"
              iconType="circle"
              wrapperStyle={{ fontSize: "12px", paddingBottom: "16px" }}
            />

            <Line
              type="monotone"
              dataKey="created_tasks"
              name="Created"
              stroke="#6366F1"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
            />

            <Line
              type="monotone"
              dataKey="completed_tasks"
              name="Completed"
              stroke="#10B981"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
