
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import Card from "../../../components/ui/Card";

const STATUS_COLORS = {
  todo: "#64748b",
  in_progress: "#0ea5e9",
  review: "#f59e0b",
  changes_requested: "#f97316",
  completed: "#10b981",
  cancelled: "#ef4444",
};

const STATUS_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  review: "In Review",
  changes_requested: "Changes Requested",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function ManagerReportCharts({
  overview = {},
  trends = {},
}) {
  const statusData = [
    "todo",
    "in_progress",
    "review",
    "changes_requested",
    "completed",
    "cancelled",
  ].map((status) => ({
    name: STATUS_LABELS[status],
    value: overview[`${status}_tasks`] || 0,
    key: status,
  }));

  const trendData = trends.data || [];
  const hasStatusData = statusData.some((item) => item.value > 0);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <Card>
        <div className="mb-5">
          <h3 className="text-base font-semibold text-[var(--tf-text)]">
            Task Status Distribution
          </h3>
          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Current task breakdown in the selected report scope
          </p>
        </div>

        {hasStatusData ? (
          <div className="h-[310px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={65}
                  outerRadius={105}
                  paddingAngle={3}
                >
                  {statusData.map((item) => (
                    <Cell
                      key={item.key}
                      fill={STATUS_COLORS[item.key]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-[310px] items-center justify-center text-sm text-[var(--tf-muted)]">
            No task status data available
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-5">
          <h3 className="text-base font-semibold text-[var(--tf-text)]">
            Productivity Trends
          </h3>
          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Tasks created and completed over time
          </p>
        </div>

        {trendData.length > 0 ? (
          <div className="h-[310px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={trendData}
                margin={{ top: 10, right: 15, left: -15, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#94a3b8"
                  opacity={0.2}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11 }}
                  minTickGap={20}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="created_tasks"
                  name="Created"
                  stroke="#6366f1"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="completed_tasks"
                  name="Completed"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-[310px] items-center justify-center text-sm text-[var(--tf-muted)]">
            No productivity trend data available
          </div>
        )}
      </Card>
    </div>
  );
}
