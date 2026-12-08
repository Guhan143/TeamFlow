
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import { ListChecks, CheckCircle2 } from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import EmptyState from "../../../components/ui/EmptyState";
import ProgressBar from "../../../components/ui/ProgressBar";
import SectionHeader from "../../../components/ui/SectionHeader";

const STATUS_CONFIG = [
  { key: "todo", label: "To Do", color: "#94A3B8" },
  { key: "in_progress", label: "In Progress", color: "#3B82F6" },
  { key: "review", label: "In Review", color: "#F59E0B" },
  { key: "changes_requested", label: "Changes Requested", color: "#F97316" },
  { key: "completed", label: "Completed", color: "#10B981" },
];

export default function MemberTaskOverview({ stats = {} }) {
  const chartData = STATUS_CONFIG.map((item) => ({
    name: item.label,
    value: Number(stats[item.key]) || 0,
    color: item.color,
  }));

  const visibleData = chartData.filter((item) => item.value > 0);

  const totalTasks = Number(stats.total_tasks) || 0;
  const completedTasks = Number(stats.completed_tasks) || 0;

  const completion = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  return (
    <div className="space-y-5">
      <Card className="min-w-0">
        <SectionHeader
          title="My Task Overview"
          description="Your assigned tasks grouped by status."
          icon={ListChecks}
        />

        {visibleData.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No task information"
            description="Your assigned task statistics will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 items-center gap-5 py-5 sm:grid-cols-2">
            <div className="h-[220px] min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={visibleData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {visibleData.map((item) => (
                      <Cell
                        key={item.name}
                        fill={item.color}
                        stroke="transparent"
                      />
                    ))}
                  </Pie>

                  <Tooltip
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
              {chartData.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-sm text-[var(--tf-muted)]">
                      {item.name}
                    </span>
                  </div>

                  <span className="text-sm font-semibold tabular-nums text-[var(--tf-text)]">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <SectionHeader
          title="My Completion"
          description="Your overall task completion progress."
          icon={CheckCircle2}
        />

        <div className="space-y-5 py-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm text-[var(--tf-muted)]">
                Completion rate
              </p>

              <p className="mt-1 text-4xl font-semibold tracking-tight text-[var(--tf-text)]">
                {completion}%
              </p>
            </div>

            <Badge variant={completion === 100 ? "success" : "info"}>
              {completedTasks} of {totalTasks} completed
            </Badge>
          </div>

          <ProgressBar
            value={completion}
            color="success"
            showLabel={false}
            height="h-3"
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "To Do", value: stats.todo },
              { label: "In Progress", value: stats.in_progress },
              { label: "In Review", value: stats.review },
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
                  {Number(item.value) || 0}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
