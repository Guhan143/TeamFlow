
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

export default function ManagerMemberPerformance({ members = [] }) {
  const chartData = members.map((member) => ({
    name: member.member_name || "Member",
    completion_rate: Number(member.completion_rate || 0),
    total_tasks: member.total_tasks || 0,
  }));

  return (
    <Card>
      <div className="mb-5">
        <h3 className="text-base font-semibold text-[var(--tf-text)]">
          Member Performance
        </h3>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Task completion rate by member
        </p>
      </div>

      {chartData.length > 0 ? (
        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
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
                width={110}
                tick={{ fontSize: 11 }}
              />
              <Tooltip
                formatter={(value, name) => [
                  name === "completion_rate"
                    ? `${Number(value).toFixed(1)}%`
                    : value,
                  name === "completion_rate" ? "Completion Rate" : "Total Tasks",
                ]}
              />
              <Bar
                dataKey="completion_rate"
                name="Completion Rate"
                fill="#0ea5e9"
                radius={[0, 6, 6, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-[340px] items-center justify-center text-sm text-[var(--tf-muted)]">
          No member performance data available
        </div>
      )}
    </Card>
  );
}
