
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Users } from "lucide-react";
import Card from "../ui/Card";

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  const team = payload[0].payload;

  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3 shadow-lg">
      <p className="font-semibold text-[var(--tf-text)]">{team.team_name}</p>
      <div className="mt-2 space-y-1 text-sm text-[var(--tf-muted)]">
        <p>Completion: {team.completion_rate}%</p>
        <p>Total tasks: {team.total_tasks}</p>
        <p>Completed: {team.completed_tasks}</p>
        <p>In progress: {team.in_progress_tasks}</p>
        <p>Members: {team.total_members}</p>
      </div>
    </div>
  );
};

export default function TeamPerformance({ data = [] }) {
  const chartData = data.map((team) => ({
    ...team,
    team_name: team.team_name || "Unnamed team",
    completion_rate: Math.min(
      100,
      Math.max(0, Number(team.completion_rate) || 0)
    ),
    total_tasks: Number(team.total_tasks) || 0,
    completed_tasks: Number(team.completed_tasks) || 0,
    in_progress_tasks: Number(team.in_progress_tasks) || 0,
    total_members: Number(team.total_members) || 0,
  }));

  const averageCompletion = chartData.length
    ? chartData.reduce((sum, team) => sum + team.completion_rate, 0) /
      chartData.length
    : 0;

  return (
    <Card className="h-full">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--tf-text)]">
            Team Performance
          </h3>
          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Completion rate across teams
          </p>
        </div>
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-3">
          <Users className="h-5 w-5 text-[var(--tf-primary)]" />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">Total teams</p>
          <p className="mt-1 text-2xl font-bold text-[var(--tf-text)]">
            {chartData.length}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">Average completion</p>
          <p className="mt-1 text-2xl font-bold text-[var(--tf-text)]">
            {averageCompletion.toFixed(1)}%
          </p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[var(--tf-muted)]">
          No team performance data available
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
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
                tick={{ fill: "var(--tf-muted)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="team_name"
                width={110}
                tick={{ fill: "var(--tf-text)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--tf-surface-secondary)" }} />
              <Bar
                dataKey="completion_rate"
                name="Completion"
                fill="#6366F1"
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
