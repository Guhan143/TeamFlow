
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BriefcaseBusiness } from "lucide-react";
import Card from "../ui/Card";

const workloadColors = {
  todo_tasks: "#94A3B8",
  in_progress_tasks: "#0EA5E9",
  review_tasks: "#F59E0B",
  completed_tasks: "#10B981",
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  const member = payload[0].payload;

  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3 shadow-lg">
      <p className="font-semibold text-[var(--tf-text)]">{member.member_name}</p>
      <div className="mt-2 space-y-1 text-sm text-[var(--tf-muted)]">
        <p>To Do: {member.todo_tasks}</p>
        <p>In Progress: {member.in_progress_tasks}</p>
        <p>In Review: {member.review_tasks}</p>
        <p>Completed: {member.completed_tasks}</p>
        <p>Overdue: {member.overdue_tasks}</p>
        <p className="border-t border-[var(--tf-border)] pt-2 font-semibold text-[var(--tf-text)]">
          Total: {member.total_tasks}
        </p>
      </div>
    </div>
  );
};

export default function WorkloadAnalytics({ data = [] }) {
  const chartData = [...data]
    .map((member) => ({
      ...member,
      member_name: member.member_name || "Unknown member",
      total_tasks: Number(member.total_tasks) || 0,
      todo_tasks: Number(member.todo_tasks) || 0,
      in_progress_tasks: Number(member.in_progress_tasks) || 0,
      review_tasks: Number(member.review_tasks) || 0,
      completed_tasks: Number(member.completed_tasks) || 0,
      overdue_tasks: Number(member.overdue_tasks) || 0,
    }))
    .sort((a, b) => b.total_tasks - a.total_tasks)
    .slice(0, 10);

  const totalWorkload = chartData.reduce(
    (sum, member) => sum + member.total_tasks,
    0
  );

  const totalOverdue = chartData.reduce(
    (sum, member) => sum + member.overdue_tasks,
    0
  );

  return (
    <Card className="h-full">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--tf-text)]">
            Workload Distribution
          </h3>
          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Task status breakdown by member
          </p>
        </div>
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-3">
          <BriefcaseBusiness className="h-5 w-5 text-[var(--tf-primary)]" />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">Total workload</p>
          <p className="mt-1 text-2xl font-bold text-[var(--tf-text)]">
            {totalWorkload.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">Overdue tasks</p>
          <p className="mt-1 text-2xl font-bold text-[var(--tf-danger)]">
            {totalOverdue.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[var(--tf-muted)]">
          No workload data available
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
            {Object.entries(workloadColors).map(([key, color]) => (
              <div key={key} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs text-[var(--tf-muted)]">
                  {{
                    todo_tasks: "To Do",
                    in_progress_tasks: "In Progress",
                    review_tasks: "In Review",
                    completed_tasks: "Completed",
                  }[key]}
                </span>
              </div>
            ))}
          </div>

          <div
            className="mt-4 w-full"
            style={{ height: Math.max(280, chartData.length * 58) }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                barCategoryGap={14}
              >
                <CartesianGrid
                  stroke="var(--tf-border)"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: "var(--tf-muted)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="member_name"
                  width={110}
                  tick={{ fill: "var(--tf-text)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--tf-surface-secondary)" }} />
                <Bar
                  dataKey="todo_tasks"
                  stackId="workload"
                  fill={workloadColors.todo_tasks}
                  name="To Do"
                />
                <Bar
                  dataKey="in_progress_tasks"
                  stackId="workload"
                  fill={workloadColors.in_progress_tasks}
                  name="In Progress"
                />
                <Bar
                  dataKey="review_tasks"
                  stackId="workload"
                  fill={workloadColors.review_tasks}
                  name="In Review"
                />
                <Bar
                  dataKey="completed_tasks"
                  stackId="workload"
                  fill={workloadColors.completed_tasks}
                  name="Completed"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Card>
  );
}
