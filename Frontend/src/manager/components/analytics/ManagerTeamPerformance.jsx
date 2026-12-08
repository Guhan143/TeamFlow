
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";

export default function ManagerTeamPerformance({ teams = [] }) {
  const chartData = teams.map((team) => ({
    name: team.team_name || "Unnamed Team",
    completion_rate: Number(team.completion_rate || 0),
    total_tasks: team.total_tasks || 0,
  }));

  return (
    <Card>
      <div className="mb-5">
        <h3 className="text-base font-semibold text-[var(--tf-text)]">
          Team Performance
        </h3>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Compare task completion rates across your teams
        </p>
      </div>

      {chartData.length > 0 ? (
        <>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 15, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#94a3b8"
                  opacity={0.2}
                />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={100}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  formatter={(value) => [`${Number(value).toFixed(1)}%`, "Completion"]}
                />
                <Bar
                  dataKey="completion_rate"
                  name="Completion Rate"
                  radius={[0, 6, 6, 0]}
                  maxBarSize={28}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={
                        entry.completion_rate >= 75
                          ? "#10b981"
                          : entry.completion_rate >= 40
                            ? "#f59e0b"
                            : "#ef4444"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 space-y-3 border-t border-[var(--tf-border)] pt-4">
            {teams.map((team) => (
              <div
                key={team.team_id}
                className="flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-medium text-[var(--tf-text)]">
                    {team.team_name}
                  </p>
                  <p className="text-xs text-[var(--tf-muted)]">
                    {team.total_members || 0} members · {team.total_tasks || 0} tasks
                  </p>
                </div>
                <Badge
                  variant={
                    Number(team.completion_rate || 0) >= 75
                      ? "success"
                      : Number(team.completion_rate || 0) >= 40
                        ? "warning"
                        : "neutral"
                  }
                >
                  {Number(team.completion_rate || 0).toFixed(1)}%
                </Badge>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="flex h-[300px] items-center justify-center text-sm text-[var(--tf-muted)]">
          No team performance data available
        </div>
      )}
    </Card>
  );
}
