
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

const numberFormat = new Intl.NumberFormat("en-IN");

const formatNumber = (value) =>
  numberFormat.format(Number(value) || 0);

const workloadColors = {
  todo_tasks: "#94A3B8",
  in_progress_tasks: "#0EA5E9",
  review_tasks: "#F59E0B",
  completed_tasks: "#10B981",
};

const workloadLabels = {
  todo_tasks: "To Do",
  in_progress_tasks: "In Progress",
  review_tasks: "In Review",
  completed_tasks: "Completed",
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  const member = payload[0].payload;

  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3 shadow-xl">
      <p className="font-semibold text-[var(--tf-text)]">
        {member.member_name}
      </p>

      <div className="mt-3 space-y-1.5 text-xs text-[var(--tf-muted)]">
        <p>To Do: {formatNumber(member.todo_tasks)}</p>
        <p>In Progress: {formatNumber(member.in_progress_tasks)}</p>
        <p>In Review: {formatNumber(member.review_tasks)}</p>
        <p>Completed: {formatNumber(member.completed_tasks)}</p>
        <p>Overdue: {formatNumber(member.overdue_tasks)}</p>
        <p className="border-t border-[var(--tf-border)] pt-2 font-semibold text-[var(--tf-text)]">
          Total: {formatNumber(member.total_tasks)}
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

        <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
          <BriefcaseBusiness size={21} />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">Total workload</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--tf-text)]">
            {formatNumber(totalWorkload)}
          </p>
        </div>

        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">Overdue tasks</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--tf-danger)]">
            {formatNumber(totalOverdue)}
          </p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="mt-5 flex h-64 flex-col items-center justify-center rounded-xl bg-[var(--tf-surface-secondary)]">
          <BriefcaseBusiness size={30} className="text-[var(--tf-muted)]" />
          <p className="mt-3 text-sm text-[var(--tf-muted)]">
            No workload data available
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3">
            {Object.entries(workloadColors).map(([key, color]) => (
              <div key={key} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs text-[var(--tf-muted)]">
                  {workloadLabels[key]}
                </span>
              </div>
            ))}
          </div>

          <div
            className="mt-5 w-full"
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
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "var(--tf-surface-secondary)" }}
                />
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
