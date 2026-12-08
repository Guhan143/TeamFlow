
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";

import Card from "../../../components/ui/Card";

const COLORS = [
  "#64748b",
  "#0ea5e9",
  "#f59e0b",
  "#f97316",
  "#10b981",
  "#ef4444",
];

export default function ManagerTaskAnalytics({ data = {} }) {
  const chartData = [
    { name: "To Do", value: data.todo_tasks || 0 },
    { name: "In Progress", value: data.in_progress_tasks || 0 },
    { name: "In Review", value: data.review_tasks || 0 },
    { name: "Changes Requested", value: data.changes_requested_tasks || 0 },
    { name: "Completed", value: data.completed_tasks || 0 },
    { name: "Cancelled", value: data.cancelled_tasks || 0 },
  ];

  const hasData = chartData.some((item) => item.value > 0);

  return (
    <Card>
      <div className="mb-5">
        <h3 className="text-base font-semibold text-[var(--tf-text)]">
          Task Status Overview
        </h3>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Distribution of tasks by their current status
        </p>
      </div>

      {hasData ? (
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="46%"
                innerRadius={68}
                outerRadius={105}
                paddingAngle={3}
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend verticalAlign="bottom" height={40} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-[300px] items-center justify-center text-sm text-[var(--tf-muted)]">
          No task status data available
        </div>
      )}

      <div className="mt-3 border-t border-[var(--tf-border)] pt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-[var(--tf-muted)]">Overdue Tasks</span>
          <span className="font-semibold text-red-500">
            {data.overdue_tasks || 0}
          </span>
        </div>
      </div>
    </Card>
  );
}
