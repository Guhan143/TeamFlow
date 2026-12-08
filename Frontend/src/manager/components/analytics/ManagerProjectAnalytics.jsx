
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Card from "../../../components/ui/Card";

export default function ManagerProjectAnalytics({ data = {} }) {
  const chartData = [
    { name: "Planning", projects: data.planning_projects || 0 },
    { name: "In Progress", projects: data.in_progress_projects || 0 },
    { name: "On Hold", projects: data.on_hold_projects || 0 },
    { name: "Completed", projects: data.completed_projects || 0 },
    { name: "Cancelled", projects: data.cancelled_projects || 0 },
  ];

  const hasData = chartData.some((item) => item.projects > 0);

  return (
    <Card>
      <div className="mb-5">
        <h3 className="text-base font-semibold text-[var(--tf-text)]">
          Project Status
        </h3>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Number of projects in each stage
        </p>
      </div>

      {hasData ? (
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#94a3b8"
                opacity={0.2}
              />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar
                dataKey="projects"
                name="Projects"
                fill="#6366f1"
                radius={[6, 6, 0, 0]}
                maxBarSize={48}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-[300px] items-center justify-center text-sm text-[var(--tf-muted)]">
          No project data available
        </div>
      )}

      <div className="mt-3 border-t border-[var(--tf-border)] pt-4">
        <div className="flex justify-between text-sm">
          <span className="text-[var(--tf-muted)]">Average Progress</span>
          <span className="font-semibold text-[var(--tf-text)]">
            {Number(data.average_progress || 0).toFixed(1)}%
          </span>
        </div>
      </div>
    </Card>
  );
}
