
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Card from "../../../components/ui/Card";

export default function ManagerTrendChart({
  data = [],
  period = "daily",
}) {
  const hasData = data.length > 0;

  return (
    <Card>
      <div className="mb-5">
        <h3 className="text-base font-semibold text-[var(--tf-text)]">
          Task Activity Trends
        </h3>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Tasks created compared with tasks completed ({period})
        </p>
      </div>

      {hasData ? (
        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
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
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="completed_tasks"
                name="Completed"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ r: 3 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-[340px] items-center justify-center text-sm text-[var(--tf-muted)]">
          No trend data available for this period
        </div>
      )}
    </Card>
  );
}
