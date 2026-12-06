
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  FolderKanban,
  CheckSquare,
  Clock3,
  RefreshCw,
  CalendarDays,
  Activity,
  AlertCircle,
  ListTodo,
  CheckCircle2,
  TrendingUp,
  PauseCircle,
  Timer,
  Target,
  ArrowUpRight,
} from "lucide-react";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import KpiCard from "../../components/ui/KpiCard";
import EmptyState from "../../components/ui/EmptyState";
import LoadingState from "../../components/ui/LoadingState";
import ProgressBar from "../../components/ui/ProgressBar";
import SectionHeader from "../../components/ui/SectionHeader";
import DataTable from "../../components/ui/DataTable/DataTable";
import PageHeader from "../../components/common/PageHeader";

import { dashboardService } from "../../services/dashboardService";

const numberFormat = new Intl.NumberFormat("en-IN");

const formatNumber = (value) =>
  numberFormat.format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatLabel = (value = "") =>
  String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const roleLabels = {
  admin: "Administrator",
  team_manager: "Team Manager",
  team_leader: "Team Leader",
  member: "Team Member",
};

const getRoleLabel = (role) =>
  roleLabels[role] || "Workspace";

const taskColors = {
  todo: "#94A3B8",
  in_progress: "#0EA5E9",
  review: "#F59E0B",
  changes_requested: "#EF4444",
  completed: "#10B981",
  cancelled: "#64748B",
};

const projectColors = {
  planning: "#94A3B8",
  in_progress: "#0EA5E9",
  on_hold: "#F59E0B",
  completed: "#10B981",
  cancelled: "#64748B",
};

const getStatusVariant = (status) => {
  const variants = {
    completed: "success",
    in_progress: "info",
    review: "warning",
    changes_requested: "danger",
    todo: "neutral",
    cancelled: "neutral",
  };

  return variants[status] || "neutral";
};

const getPriorityVariant = (priority) => {
  const variants = {
    critical: "danger",
    urgent: "danger",
    high: "danger",
    medium: "warning",
    low: "info",
  };

  return variants[priority] || "neutral";
};

function DashboardEmptyState({ message }) {
  return (
    <EmptyState
      icon={Activity}
      title="No information available"
      description={message}
    />
  );
}

/* --------------------------------
   CHART TOOLTIP
-------------------------------- */

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;

  const item = payload[0].payload;

  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3 shadow-lg">
      <p className="text-sm font-semibold text-[var(--tf-text)]">
        {item.label}
      </p>

      <p className="mt-1 text-sm text-[var(--tf-muted)]">
        {formatNumber(item.value)} items
      </p>
    </div>
  );
}

/* --------------------------------
   TASK STATUS CHART
-------------------------------- */

function TaskStatusChart({ taskSummary }) {
  const data = useMemo(
    () => [
      {
        key: "todo",
        label: "To Do",
        value: Number(taskSummary.todo) || 0,
      },
      {
        key: "in_progress",
        label: "In Progress",
        value: Number(taskSummary.in_progress) || 0,
      },
      {
        key: "review",
        label: "In Review",
        value: Number(taskSummary.review) || 0,
      },
      {
        key: "changes_requested",
        label: "Changes Requested",
        value: Number(taskSummary.changes_requested) || 0,
      },
      {
        key: "completed",
        label: "Completed",
        value: Number(taskSummary.completed) || 0,
      },
      {
        key: "cancelled",
        label: "Cancelled",
        value: Number(taskSummary.cancelled) || 0,
      },
    ],
    [taskSummary],
  );

  const chartData = data.filter((item) => item.value > 0);

  const total = data.reduce(
    (sum, item) => sum + item.value,
    0,
  );

  return (
    <Card className="h-full">
      <SectionHeader
        title="Task Status"
        description="Distribution of tasks by current status"
        icon={ListTodo}
      />

      {total === 0 ? (
        <DashboardEmptyState message="No task status data available." />
      ) : (
        <div className="mt-5 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
          <div className="relative mx-auto h-56 w-full max-w-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={65}
                  outerRadius={92}
                  paddingAngle={3}
                  stroke="none"
                >
                  {chartData.map((item) => (
                    <Cell
                      key={item.key}
                      fill={taskColors[item.key]}
                    />
                  ))}
                </Pie>

                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-3xl font-bold text-[var(--tf-text)]">
                {formatNumber(total)}
              </p>
              <p className="text-xs text-[var(--tf-muted)]">
                Total Tasks
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {data.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: taskColors[item.key],
                    }}
                  />

                  <span className="truncate text-xs text-[var(--tf-muted)]">
                    {item.label}
                  </span>
                </div>

                <span className="text-sm font-semibold text-[var(--tf-text)]">
                  {formatNumber(item.value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

/* --------------------------------
   PROJECT STATUS CHART
-------------------------------- */

function ProjectStatusChart({ projectSummary }) {
  const total = Number(projectSummary.total_projects) || 0;

  const active = Number(projectSummary.active_projects) || 0;
  const completed = Number(projectSummary.completed_projects) || 0;
  const onHold = Number(projectSummary.on_hold_projects) || 0;
  const cancelled = Number(projectSummary.cancelled_projects) || 0;

  // Backend does not currently return planning_projects.
  // Calculate it from the total project count.
  const planning = Math.max(
    0,
    total - active - completed - onHold - cancelled,
  );

  const data = [
    {
      key: "planning",
      label: "Planning",
      value: planning,
    },
    {
      key: "in_progress",
      label: "In Progress",
      value: active,
    },
    {
      key: "on_hold",
      label: "On Hold",
      value: onHold,
    },
    {
      key: "completed",
      label: "Completed",
      value: completed,
    },
    {
      key: "cancelled",
      label: "Cancelled",
      value: cancelled,
    },
  ];

  return (
    <Card className="h-full">
      <SectionHeader
        title="Project Overview"
        description="Project distribution by status"
        icon={FolderKanban}
      />

      {total === 0 ? (
        <DashboardEmptyState message="No project information available." />
      ) : (
        <>
          <div className="mt-6">
            <div className="mb-2 flex items-end justify-between">
              <div>
                <p className="text-xs text-[var(--tf-muted)]">
                  Total Projects
                </p>

                <p className="mt-1 text-3xl font-bold text-[var(--tf-text)]">
                  {formatNumber(total)}
                </p>
              </div>

              <Badge variant="info">
                {formatNumber(active)} Active
              </Badge>
            </div>

            <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--tf-surface-secondary)]">
              {data.map((item) => (
                <div
                  key={item.key}
                  title={`${item.label}: ${item.value}`}
                  style={{
                    width: `${total ? (item.value / total) * 100 : 0}%`,
                    backgroundColor: projectColors[item.key],
                  }}
                />
              ))}
            </div>
          </div>

          <div className="mt-6 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{
                  top: 5,
                  right: 5,
                  left: -20,
                  bottom: 5,
                }}
              >
                <CartesianGrid
                  stroke="var(--tf-border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  tick={{
                    fill: "var(--tf-muted)",
                    fontSize: 10,
                  }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{
                    fill: "var(--tf-muted)",
                    fontSize: 11,
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip content={<ChartTooltip />} />

                <Bar
                  dataKey="value"
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                >
                  {data.map((item) => (
                    <Cell
                      key={item.key}
                      fill={projectColors[item.key]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Card>
  );
}

/* --------------------------------
   TASK COMPLETION
-------------------------------- */

function TaskProgressCard({ stats, taskSummary }) {
  const total = Number(stats.total_tasks) || 0;

  const completed =
    Number(stats.completed_tasks ?? taskSummary.completed) || 0;

  const percentage = total
    ? Math.min(100, (completed / total) * 100)
    : 0;

  return (
    <Card>
      <SectionHeader
        title="Task Completion"
        description="Overall completed task progress"
        icon={Target}
      />

      <div className="mt-6 flex items-end justify-between gap-3">
        <div>
          <p className="text-4xl font-bold text-[var(--tf-text)]">
            {percentage.toFixed(1)}%
          </p>

          <p className="mt-2 text-sm text-[var(--tf-muted)]">
            {formatNumber(completed)} of {formatNumber(total)} tasks completed
          </p>
        </div>

        <div className="rounded-xl bg-[var(--tf-success)]/10 p-3 text-[var(--tf-success)]">
          <TrendingUp size={23} />
        </div>
      </div>

      <div className="mt-6">
        <ProgressBar
          value={percentage}
          color="success"
          height="h-3"
          showLabel
        />
      </div>

      <div className="mt-3 flex justify-between text-xs text-[var(--tf-muted)]">
        <span>0%</span>
        <span>100%</span>
      </div>
    </Card>
  );
}

/* --------------------------------
   WORKSPACE SNAPSHOT
-------------------------------- */

function WorkspaceSnapshot({ stats, projectSummary }) {
  const metrics = [
    {
      label: "Overdue Tasks",
      value: stats.overdue_tasks,
      icon: Timer,
      iconColor: "text-[var(--tf-danger)] bg-[var(--tf-danger)]/10",
      valueColor: "text-[var(--tf-danger)]",
    },
    {
      label: "Completed Tasks",
      value: stats.completed_tasks,
      icon: CheckCircle2,
      iconColor: "text-[var(--tf-success)] bg-[var(--tf-success)]/10",
      valueColor: "text-[var(--tf-success)]",
    },
    {
      label: "Projects On Hold",
      value: projectSummary.on_hold_projects,
      icon: PauseCircle,
      iconColor: "text-amber-500 bg-amber-500/10",
      valueColor: "text-[var(--tf-text)]",
    },
    {
      label: "Active Projects",
      value: projectSummary.active_projects,
      icon: Target,
      iconColor: "text-[var(--tf-primary)] bg-[var(--tf-primary)]/10",
      valueColor: "text-[var(--tf-text)]",
    },
  ];

  return (
    <Card>
      <SectionHeader
        title="Workspace Snapshot"
        description="Key workspace metrics"
        icon={TrendingUp}
      />

      <div className="mt-5 space-y-5">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <div
              key={metric.label}
              className="flex items-center justify-between gap-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className={`rounded-lg p-2 ${metric.iconColor}`}>
                  <Icon size={18} />
                </div>

                <span className="text-sm text-[var(--tf-muted)]">
                  {metric.label}
                </span>
              </div>

              <span className={`font-semibold ${metric.valueColor}`}>
                {formatNumber(metric.value)}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* --------------------------------
   UPCOMING DEADLINES
-------------------------------- */

function UpcomingDeadlinesTable({ deadlines }) {
  const columns = [
    {
      key: "title",
      header: "Task",
      accessor: (row) => row.title || "Untitled task",
      className: "max-w-64 truncate font-medium",
    },
    {
      key: "due_date",
      header: "Due Date",
      accessor: (row) => formatDate(row.due_date),
    },
    {
      key: "status",
      header: "Status",
      render: (_, row) => (
        <Badge variant={getStatusVariant(row.status)}>
          {formatLabel(row.status || "todo")}
        </Badge>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (_, row) => (
        <Badge variant={getPriorityVariant(row.priority)}>
          {formatLabel(row.priority || "medium")}
        </Badge>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={deadlines}
      getRowId={(row, index) => row.task_id || index}
      minWidth="650px"
      emptyTitle="No upcoming deadlines"
      emptyDescription="Tasks approaching their due dates will appear here."
    />
  );
}

/* --------------------------------
   RECENT ACTIVITIES
-------------------------------- */

function RecentActivityTable({ activities }) {
  const columns = [
    {
      key: "message",
      header: "Activity",
      accessor: (row) =>
        row.message || formatLabel(row.action || "Activity"),
      className: "max-w-72",
    },
    {
      key: "action",
      header: "Action",
      render: (_, row) => (
        <Badge variant="neutral">
          {formatLabel(row.action || "Activity")}
        </Badge>
      ),
    },
    {
      key: "created_at",
      header: "Date",
      accessor: (row) => formatDate(row.created_at),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={activities}
      getRowId={(row, index) => row.id || index}
      minWidth="550px"
      emptyTitle="No recent activities"
      emptyDescription="Workspace updates and activities will appear here."
    />
  );
}

/* --------------------------------
   ROLE-BASED KPI CARDS
-------------------------------- */

function getRoleStatCards(role, stats) {
  const cards = {
    admin: [
      {
        title: "Total Users",
        value: stats.total_users,
        description: "Active workspace users",
        icon: Users,
        iconColor: "primary",
      },
      {
        title: "Total Teams",
        value: stats.total_teams,
        description: "Teams in the workspace",
        icon: Users,
        iconColor: "success",
      },
      {
        title: "Total Projects",
        value: stats.total_projects,
        description: "Projects across the workspace",
        icon: FolderKanban,
        iconColor: "warning",
      },
      {
        title: "Total Tasks",
        value: stats.total_tasks,
        description: "Tasks across the workspace",
        icon: CheckSquare,
        iconColor: "success",
      },
    ],

    team_manager: [
      {
        title: "Team Members",
        value: stats.total_members,
        description: "Members across your teams",
        icon: Users,
        iconColor: "primary",
      },
      {
        title: "Managed Teams",
        value: stats.total_teams,
        description: "Teams under your management",
        icon: Users,
        iconColor: "success",
      },
      {
        title: "Assigned Projects",
        value: stats.total_projects,
        description: "Projects under your management",
        icon: FolderKanban,
        iconColor: "warning",
      },
      {
        title: "Pending Reviews",
        value: stats.review_tasks,
        description: "Tasks awaiting review",
        icon: Clock3,
        iconColor: "warning",
      },
    ],

    team_leader: [
      {
        title: "My Team Members",
        value: stats.total_members,
        description: "Members in your team",
        icon: Users,
        iconColor: "primary",
      },
      {
        title: "Assigned Projects",
        value: stats.total_projects,
        description: "Projects assigned to your team",
        icon: FolderKanban,
        iconColor: "success",
      },
      {
        title: "Total Tasks",
        value: stats.total_tasks,
        description: "Tasks within your team",
        icon: CheckSquare,
        iconColor: "warning",
      },
      {
        title: "Pending Reviews",
        value: stats.review_tasks,
        description: "Submissions awaiting review",
        icon: Clock3,
        iconColor: "warning",
      },
    ],

    member: [
      {
        title: "My Tasks",
        value: stats.total_tasks,
        description: "Tasks assigned to you",
        icon: CheckSquare,
        iconColor: "primary",
      },
      {
        title: "In Progress",
        value: stats.in_progress_tasks,
        description: "Tasks currently in progress",
        icon: Clock3,
        iconColor: "warning",
      },
      {
        title: "Pending Tasks",
        value: stats.pending_tasks,
        description: "Tasks waiting to be started or updated",
        icon: ListTodo,
        iconColor: "primary",
      },
      {
        title: "Completed Tasks",
        value: stats.completed_tasks,
        description: "Tasks successfully completed",
        icon: CheckCircle2,
        iconColor: "success",
      },
    ],
  };

  return cards[role] || cards.member;
}

/* --------------------------------
   MAIN DASHBOARD
-------------------------------- */

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      setError("");

      const data = await dashboardService.getOverview();

      setDashboard(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Unable to load dashboard information.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading && !dashboard) {
    return (
      <LoadingState
        message="Loading your dashboard..."
        fullPage
      />
    );
  }

  if (error && !dashboard) {
    return (
      <Card>
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-1 shrink-0 text-[var(--tf-danger)]"
            size={22}
          />

          <div className="flex-1">
            <h3 className="font-semibold text-[var(--tf-text)]">
              Dashboard could not be loaded
            </h3>

            <p className="mt-2 text-sm text-[var(--tf-muted)]">
              {error}
            </p>

            <Button
              className="mt-4"
              onClick={() => fetchDashboard(true)}
              loading={refreshing}
            >
              <RefreshCw size={16} />
              Try Again
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  const stats = dashboard?.stats || {};
  const taskSummary = dashboard?.task_summary || {};
  const projectSummary = dashboard?.project_summary || {};

  const role = dashboard?.role || "member";

  const statCards = getRoleStatCards(role, stats);

  const activities = dashboard?.recent_activities || [];
  const deadlines = dashboard?.upcoming_deadlines || [];

  return (
    <div className="space-y-7">
      {/* Header */}
      <PageHeader
        title="Dashboard Overview"
        description={`Monitor your workspace, projects, and team activities · ${getRoleLabel(role)}`}
        icon={Activity}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => fetchDashboard(true)}
            loading={refreshing}
            disabled={refreshing}
          >
            <RefreshCw size={16} />
            Refresh
          </Button>
        }
      />

      {/* Refresh Error */}
      {error && dashboard && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-3 text-sm text-[var(--tf-danger)]">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => (
          <KpiCard
            key={stat.title}
            {...stat}
          />
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <TaskStatusChart taskSummary={taskSummary} />

        <ProjectStatusChart projectSummary={projectSummary} />
      </div>

      {/* Progress and Snapshot */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <TaskProgressCard
            stats={stats}
            taskSummary={taskSummary}
          />
        </div>

        <WorkspaceSnapshot
          stats={stats}
          projectSummary={projectSummary}
        />
      </div>

      {/* Upcoming Deadlines */}
      <div className="space-y-4">
        <SectionHeader
          title="Upcoming Deadlines"
          description="Tasks approaching their due dates"
          icon={CalendarDays}
        />

        <UpcomingDeadlinesTable deadlines={deadlines} />
      </div>

      {/* Recent Activities */}
      <div className="space-y-4">
        <SectionHeader
          title="Recent Activity"
          description="Latest updates from your workspace"
          icon={Activity}
        />

        <RecentActivityTable activities={activities} />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[var(--tf-border)] pt-4 text-xs text-[var(--tf-muted)]">
        <span>{getRoleLabel(role)} Dashboard</span>

        <span className="flex items-center gap-1">
          Workspace insights
          <ArrowUpRight size={13} />
        </span>
      </div>
    </div>
  );
}
