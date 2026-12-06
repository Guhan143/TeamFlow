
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

const numberFormat = new Intl.NumberFormat("en-IN");

const formatNumber = (value) =>
  numberFormat.format(Number(value) || 0);

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  const team = payload[0].payload;

  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3 shadow-xl">
      <p className="font-semibold text-[var(--tf-text)]">
        {team.team_name}
      </p>
      <div className="mt-3 space-y-1.5 text-xs text-[var(--tf-muted)]">
        <p>Completion: {team.completion_rate}%</p>
        <p>Total tasks: {formatNumber(team.total_tasks)}</p>
        <p>Completed: {formatNumber(team.completed_tasks)}</p>
        <p>In progress: {formatNumber(team.in_progress_tasks)}</p>
        <p>Members: {formatNumber(team.total_members)}</p>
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

  const totalMembers = chartData.reduce(
    (sum, team) => sum + team.total_members,
    0
  );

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

        <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
          <Users size={21} />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">Total teams</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--tf-text)]">
            {formatNumber(chartData.length)}
          </p>
        </div>

        <div className="rounded-xl bg-[var(--tf-surface-secondary)] p-4">
          <p className="text-xs text-[var(--tf-muted)]">Average completion</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--tf-text)]">
            {averageCompletion.toFixed(1)}%
          </p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="mt-5 flex h-64 flex-col items-center justify-center rounded-xl bg-[var(--tf-surface-secondary)]">
          <Users size={30} className="text-[var(--tf-muted)]" />
          <p className="mt-3 text-sm text-[var(--tf-muted)]">
            No team performance data available
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="text-xs text-[var(--tf-muted)]">
              {formatNumber(totalMembers)} team members
            </p>
            <p className="text-xs font-medium text-[var(--tf-primary)]">
              Completion rate
            </p>
          </div>

          <div
            className="mt-3 w-full"
            style={{ height: Math.max(260, chartData.length * 58) }}
          >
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
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "var(--tf-surface-secondary)" }}
                />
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
        </>
      )}
    </Card>
  );
}
