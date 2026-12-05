
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { TrendingUp, Activity } from "lucide-react";
import Card from "../ui/Card";

const numberFormat = new Intl.NumberFormat("en-IN");

const formatNumber = (value) =>
  numberFormat.format(Number(value) || 0);

const periodLabels = {
  daily: "Daily activity",
  weekly: "Weekly activity",
  monthly: "Monthly activity",
};

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="min-w-[160px] rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-3 shadow-lg">
      <p className="mb-3 text-xs font-semibold text-[var(--tf-text)]">
        {label}
      </p>

      {payload.map((item) => (
        <div
          key={item.dataKey}
          className="mb-2 flex items-center justify-between gap-4 last:mb-0"
        >
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-xs text-[var(--tf-muted)]">
              {item.name}
            </span>
          </div>

          <span className="text-sm font-semibold text-[var(--tf-text)]">
            {formatNumber(item.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsTrends({
  data = [],
  period = "daily",
}) {
  const chartData = data.map((item) => ({
    ...item,
    label: item.label || item.date || "",
    created_tasks: Number(item.created_tasks) || 0,
    completed_tasks: Number(item.completed_tasks) || 0,
  }));

  const totalCreated = chartData.reduce(
    (sum, item) => sum + item.created_tasks,
    0
  );

  const totalCompleted = chartData.reduce(
    (sum, item) => sum + item.completed_tasks,
    0
  );

  const hasData = chartData.length > 0;

  const completionPercentage =
    totalCreated > 0
      ? (totalCompleted / totalCreated) * 100
      : 0;

  return (
    <Card className="h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[var(--tf-primary)]/10 p-2.5 text-[var(--tf-primary)]">
            <TrendingUp size={20} />
          </div>

          <div>
            <h3 className="font-semibold text-[var(--tf-text)]">
              Task Activity Trends
            </h3>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              Created vs completed task activity
            </p>
          </div>
        </div>

        <span className="rounded-lg bg-[var(--tf-surface-secondary)] px-3 py-1.5 text-xs font-medium capitalize text-[var(--tf-muted)]">
          {periodLabels[period] || "Task activity"}
        </span>
      </div>

      {/* Summary */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-sky-500/10 p-4">
          <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
            Tasks Created
          </p>

          <p className="mt-2 text-2xl font-bold text-[var(--tf-text)]">
            {formatNumber(totalCreated)}
          </p>
        </div>

        <div className="rounded-xl bg-emerald-500/10 p-4">
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Tasks Completed
          </p>

          <p className="mt-2 text-2xl font-bold text-[var(--tf-text)]">
            {formatNumber(totalCompleted)}
          </p>
        </div>
      </div>

      {/* Chart */}
      {hasData ? (
        <div className="mt-6">
          <div className="mb-4 flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
              <span className="text-xs text-[var(--tf-muted)]">
                Created
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span className="text-xs text-[var(--tf-muted)]">
                Completed
              </span>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{
                  top: 10,
                  right: 8,
                  left: -18,
                  bottom: 0,
                }}
              >
                <defs>
                  <linearGradient
                    id="createdTasksGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#0EA5E9"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor="#0EA5E9"
                      stopOpacity={0}
                    />
                  </linearGradient>

                  <linearGradient
                    id="completedTasksGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#10B981"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor="#10B981"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="var(--tf-border)"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  tick={{
                    fill: "var(--tf-muted)",
                    fontSize: 11,
                  }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={12}
                  minTickGap={25}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{
                    fill: "var(--tf-muted)",
                    fontSize: 11,
                  }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                />

                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{
                    stroke: "var(--tf-muted)",
                    strokeDasharray: "4 4",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="created_tasks"
                  name="Created"
                  stroke="#0EA5E9"
                  strokeWidth={2.5}
                  fill="url(#createdTasksGradient)"
                  activeDot={{
                    r: 5,
                    strokeWidth: 2,
                    stroke: "var(--tf-surface)",
                  }}
                  animationDuration={900}
                />

                <Area
                  type="monotone"
                  dataKey="completed_tasks"
                  name="Completed"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  fill="url(#completedTasksGradient)"
                  activeDot={{
                    r: 5,
                    strokeWidth: 2,
                    stroke: "var(--tf-surface)",
                  }}
                  animationDuration={900}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[280px] flex-col items-center justify-center">
          <Activity
            size={32}
            className="text-[var(--tf-muted)]"
          />

          <p className="mt-3 text-sm font-medium text-[var(--tf-text)]">
            No activity data available
          </p>

          <p className="mt-1 text-xs text-[var(--tf-muted)]">
            Task trends will appear here when activity is recorded.
          </p>
        </div>
      )}

      {/* Footer */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--tf-border)] pt-4">
        <div>
          <p className="text-xs text-[var(--tf-muted)]">
            Completed vs created
          </p>

          <p className="mt-1 text-lg font-bold text-[var(--tf-text)]">
            {completionPercentage.toFixed(1)}%
          </p>
        </div>

        <p className="text-xs text-[var(--tf-muted)]">
          {chartData.length} data points
        </p>
      </div>
    </Card>
  );
}
