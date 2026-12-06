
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
import { Target } from "lucide-react";
import Card from "../ui/Card";

const priorityConfig = [
  { key: "low", label: "Low", color: "#0EA5E9" },
  { key: "medium", label: "Medium", color: "#F59E0B" },
  { key: "high", label: "High", color: "#F97316" },
  { key: "urgent", label: "Urgent", color: "#EF4444" },
  { key: "critical", label: "Critical", color: "#BE123C" },
];

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;

  const item = payload[0].payload;

  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3 shadow-xl">
      <p className="text-sm font-semibold text-[var(--tf-text)]">
        {item.label}
      </p>
      <p className="mt-1 text-sm text-[var(--tf-muted)]">
        {item.count} tasks ({item.percentage}%)
      </p>
    </div>
  );
};

export default function PriorityAnalytics({ data }) {
  const total = priorityConfig.reduce(
    (sum, item) => sum + (Number(data?.[item.key]) || 0),
    0
  );

  const chartData = priorityConfig.map((item) => {
    const count = Number(data?.[item.key]) || 0;

    return {
      ...item,
      count,
      percentage: total ? ((count / total) * 100).toFixed(1) : "0.0",
    };
  });

  return (
    <Card className="h-full">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--tf-text)]">
            Priority Distribution
          </h3>
          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Tasks grouped by priority
          </p>
        </div>

        <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
          <Target size={21} />
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
        <p className="text-sm text-[var(--tf-muted)]">
          Total prioritized tasks
        </p>
        <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--tf-text)]">
          {total.toLocaleString("en-IN")}
        </p>
      </div>

      {total === 0 ? (
        <div className="mt-5 flex h-64 flex-col items-center justify-center rounded-xl bg-[var(--tf-surface-secondary)]">
          <Target size={30} className="text-[var(--tf-muted)]" />
          <p className="mt-3 text-sm text-[var(--tf-muted)]">
            No priority data available
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 5, right: 18, left: 5, bottom: 5 }}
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
                  dataKey="label"
                  width={78}
                  tick={{ fill: "var(--tf-text)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "var(--tf-surface-secondary)" }}
                />
                <Bar dataKey="count" radius={[0, 7, 7, 0]} barSize={22}>
                  {chartData.map((item) => (
                    <Cell key={item.key} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--tf-border)] pt-5 sm:grid-cols-3">
            {chartData.map((item) => (
              <div key={item.key} className="flex min-w-0 items-start gap-2">
                <span
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <div className="min-w-0">
                  <p className="text-xs text-[var(--tf-muted)]">{item.label}</p>
                  <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--tf-text)]">
                    {item.count}
                    <span className="ml-1 font-normal text-[var(--tf-muted)]">
                      ({item.percentage}%)
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
