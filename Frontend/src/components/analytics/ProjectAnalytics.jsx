
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  FolderKanban,
  TrendingUp,
  Activity,
  CheckCircle2,
} from "lucide-react";
import Card from "../ui/Card";

const numberFormat = new Intl.NumberFormat("en-IN");

const formatNumber = (value) =>
  numberFormat.format(Number(value) || 0);

const formatPercentage = (value) =>
  `${(Number(value) || 0).toFixed(1)}%`;

const projectStatuses = [
  { key: "planning_projects", label: "Planning", color: "#94A3B8" },
  { key: "in_progress_projects", label: "In Progress", color: "#0EA5E9" },
  { key: "on_hold_projects", label: "On Hold", color: "#F59E0B" },
  { key: "completed_projects", label: "Completed", color: "#10B981" },
  { key: "cancelled_projects", label: "Cancelled", color: "#64748B" },
];

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;

  const item = payload[0];

  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3 shadow-xl">
      <p className="text-sm font-semibold text-[var(--tf-text)]">{item.name}</p>
      <p className="mt-1 text-sm text-[var(--tf-muted)]">
        {formatNumber(item.value)} projects
      </p>
    </div>
  );
}

export default function ProjectAnalytics({ data }) {
  const total = Number(data?.total_projects) || 0;
  const averageProgress = Number(data?.average_progress) || 0;

  const chartData = projectStatuses.map((item) => ({
    name: item.label,
    value: Number(data?.[item.key]) || 0,
    color: item.color,
  }));

  const visibleChartData = chartData.filter((item) => item.value > 0);
  const hasChartData = visibleChartData.length > 0;

  const activeProjects = Number(data?.in_progress_projects) || 0;
  const completedProjects = Number(data?.completed_projects) || 0;

  return (
    <Card className="h-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
            <FolderKanban size={21} />
          </div>
          <div>
            <h3 className="font-semibold text-[var(--tf-text)]">
              Project Analytics
            </h3>
            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              Project status and progress distribution
            </p>
          </div>
        </div>

        <span className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--tf-muted)]">
          {formatNumber(total)} Projects
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <div className="flex items-center gap-2 text-[var(--tf-primary)]">
            <TrendingUp size={17} />
            <span className="text-xs font-medium">Average Progress</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--tf-text)]">
            {formatPercentage(averageProgress)}
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--tf-border)]">
            <div
              className="h-full rounded-full bg-[var(--tf-primary)] transition-all duration-700"
              style={{
                width: `${Math.min(100, Math.max(0, averageProgress))}%`,
              }}
            />
          </div>
        </div>

        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <div className="flex items-center gap-2 text-sky-500">
            <Activity size={17} />
            <span className="text-xs font-medium">Active Projects</span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--tf-text)]">
            {formatNumber(activeProjects)}
          </p>
          <p className="mt-2 text-xs text-[var(--tf-muted)]">
            Currently in progress
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 items-center gap-5 md:grid-cols-2">
        <div className="relative h-[250px] min-w-0">
          {hasChartData ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={visibleChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={3}
                    stroke="none"
                    animationDuration={800}
                  >
                    {visibleChartData.map((item) => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-[var(--tf-text)]">
                  {formatNumber(total)}
                </span>
                <span className="mt-1 text-xs text-[var(--tf-muted)]">
                  Total Projects
                </span>
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center">
              <FolderKanban size={30} className="text-[var(--tf-muted)]" />
              <p className="mt-3 text-sm text-[var(--tf-muted)]">
                No project data available
              </p>
            </div>
          )}
        </div>

        <div className="space-y-5">
          {chartData.map((item) => {
            const percentage = total > 0 ? (item.value / total) * 100 : 0;

            return (
              <div key={item.name}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-sm text-[var(--tf-muted)]">
                      {item.name}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-sm font-semibold text-[var(--tf-text)]">
                      {formatNumber(item.value)}
                    </span>
                    <span className="ml-2 text-xs text-[var(--tf-muted)]">
                      {formatPercentage(percentage)}
                    </span>
                  </div>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--tf-surface-secondary)]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--tf-border)] pt-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 size={17} className="text-emerald-500" />
          <span className="text-sm text-[var(--tf-muted)]">
            Completed Projects
          </span>
        </div>
        <span className="text-lg font-bold text-emerald-500">
          {formatNumber(completedProjects)}
        </span>
      </div>
    </Card>
  );
}
