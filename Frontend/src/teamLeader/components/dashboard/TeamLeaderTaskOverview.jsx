
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import { CheckCircle2, ListChecks } from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import EmptyState from "../../../components/ui/EmptyState";
import ProgressBar from "../../../components/ui/ProgressBar";
import SectionHeader from "../../../components/ui/SectionHeader";

const TASK_STATUS_CONFIG = [
  { key: "todo", label: "To Do", color: "#94A3B8" },
  { key: "in_progress", label: "In Progress", color: "#3B82F6" },
  { key: "review", label: "In Review", color: "#F59E0B" },
  { key: "changes_requested", label: "Changes Requested", color: "#F97316" },
  { key: "completed", label: "Completed", color: "#10B981" },
  { key: "cancelled", label: "Cancelled", color: "#64748B" },
];

const numberValue = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export default function TeamLeaderTaskOverview({
  stats = {},
  taskSummary = {},
}) {
  const chartData = TASK_STATUS_CONFIG.map((status) => ({
    name: status.label,
    value: numberValue(taskSummary[status.key]),
    color: status.color,
  }));

  const visibleChartData = chartData.filter((item) => item.value > 0);

  const totalTasks = numberValue(stats.total_tasks);
  const completedTasks = numberValue(
    taskSummary.completed ?? stats.completed_tasks,
  );

  const completionPercentage =
    totalTasks > 0
      ? Math.round((completedTasks / totalTasks) * 100)
      : 0;

  return (
    <>
      <Card className="min-w-0">
        <SectionHeader
          title="Task Status"
          description="Distribution of tasks assigned to your team."
          icon={ListChecks}
        />

        {visibleChartData.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No task data available"
            description="Task status information will appear here when tasks are assigned."
          />
        ) : (
          <div className="grid grid-cols-1 items-center gap-5 py-5 sm:grid-cols-2">
            <div className="h-[230px] min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={visibleChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {visibleChartData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                        stroke="transparent"
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    formatter={(value, name) => [value, name]}
                    contentStyle={{
                      background: "var(--tf-surface)",
                      border: "1px solid var(--tf-border)",
                      borderRadius: "12px",
                      color: "var(--tf-text)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3">
              {chartData.map((status) => (
                <div
                  key={status.name}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: status.color }}
                    />
                    <span className="truncate text-sm text-[var(--tf-muted)]">
                      {status.name}
                    </span>
                  </div>

                  <span className="text-sm font-semibold tabular-nums text-[var(--tf-text)]">
                    {status.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <SectionHeader
          title="Task Completion"
          description="Overall completion of your team's assigned tasks."
          icon={CheckCircle2}
        />

        <div className="space-y-5 py-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm text-[var(--tf-muted)]">
                Completion rate
              </p>
              <p className="mt-1 text-4xl font-semibold tracking-tight text-[var(--tf-text)]">
                {completionPercentage}%
              </p>
            </div>

            <Badge variant={completionPercentage === 100 ? "success" : "info"}>
              {completedTasks} of {totalTasks} completed
            </Badge>
          </div>

          <ProgressBar
            value={completionPercentage}
            color="success"
            showLabel={false}
            height="h-3"
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "To Do", value: numberValue(taskSummary.todo) },
              {
                label: "In Progress",
                value: numberValue(taskSummary.in_progress),
              },
              { label: "In Review", value: numberValue(taskSummary.review) },
              { label: "Completed", value: completedTasks },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-[var(--tf-bg)] p-3"
              >
                <p className="text-xs text-[var(--tf-muted)]">
                  {item.label}
                </p>
                <p className="mt-1 text-xl font-semibold text-[var(--tf-text)]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </>
  );
}
