
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { UserRound } from "lucide-react";
import Card from "../ui/Card";

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  const member = payload[0].payload;

  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3 shadow-lg">
      <p className="font-semibold text-[var(--tf-text)]">{member.member_name}</p>
      {member.designation && (
        <p className="mt-1 text-xs text-[var(--tf-muted)]">{member.designation}</p>
      )}
      <div className="mt-2 space-y-1 text-sm text-[var(--tf-muted)]">
        <p>Completed: {member.completed_tasks}</p>
        <p>Total tasks: {member.total_tasks}</p>
        <p>Pending: {member.pending_tasks}</p>
        <p>In progress: {member.in_progress_tasks}</p>
        <p>In review: {member.review_tasks}</p>
        <p>Overdue: {member.overdue_tasks}</p>
        <p>Completion rate: {member.completion_rate}%</p>
      </div>
    </div>
  );
};

export default function MemberPerformance({ data = [], role }) {
  const chartData = [...data]
    .map((member) => ({
      ...member,
      member_name: member.member_name || "Unknown member",
      total_tasks: Number(member.total_tasks) || 0,
      completed_tasks: Number(member.completed_tasks) || 0,
      pending_tasks: Number(member.pending_tasks) || 0,
      in_progress_tasks: Number(member.in_progress_tasks) || 0,
      review_tasks: Number(member.review_tasks) || 0,
      overdue_tasks: Number(member.overdue_tasks) || 0,
      completion_rate: Number(member.completion_rate) || 0,
    }))
    .sort((a, b) => b.completed_tasks - a.completed_tasks)
    .slice(0, 8);

  const totalCompleted = chartData.reduce(
    (sum, member) => sum + member.completed_tasks,
    0
  );

  const title = role === "member" ? "My Performance" : "Member Performance";

  return (
    <Card className="h-full">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--tf-text)]">
            {title}
          </h3>
          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Completed tasks by member
          </p>
        </div>
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-3">
          <UserRound className="h-5 w-5 text-[var(--tf-primary)]" />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">
            {role === "member" ? "Your tasks" : "Members shown"}
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--tf-text)]">
            {role === "member" ? chartData[0]?.total_tasks || 0 : chartData.length}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">Completed tasks</p>
          <p className="mt-1 text-2xl font-bold text-[var(--tf-text)]">
            {totalCompleted}
          </p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[var(--tf-muted)]">
          No member performance data available
        </div>
      ) : (
        <div className="mt-5 w-full" style={{ height: Math.max(260, chartData.length * 58) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              barCategoryGap={16}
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
                dataKey="completed_tasks"
                name="Completed tasks"
                fill="#10B981"
                radius={[0, 7, 7, 0]}
                barSize={22}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
