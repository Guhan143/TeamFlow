
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Card from "../../../components/ui/Card";

export default function ManagerWorkloadAnalytics({ members = [] }) {
  const chartData = members.map((member) => ({
    name: member.member_name || "Member",
    todo: member.todo_tasks || 0,
    in_progress: member.in_progress_tasks || 0,
    review: member.review_tasks || 0,
    completed: member.completed_tasks || 0,
    overdue: member.overdue_tasks || 0,
  }));

  return (
    <Card>
      <div className="mb-5">
        <h3 className="text-base font-semibold text-[var(--tf-text)]">
          Member Workload
        </h3>
        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Current task distribution across team members
        </p>
      </div>

      {chartData.length > 0 ? (
        <div className="h-[360px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -15, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#94a3b8"
                opacity={0.2}
              />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10 }}
                interval={0}
                angle={-15}
                textAnchor="end"
                height={65}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="todo" name="To Do" stackId="tasks" fill="#64748b" />
              <Bar
                dataKey="in_progress"
                name="In Progress"
                stackId="tasks"
                fill="#0ea5e9"
              />
              <Bar
                dataKey="review"
                name="In Review"
                stackId="tasks"
                fill="#f59e0b"
              />
              <Bar
                dataKey="completed"
                name="Completed"
                stackId="tasks"
                fill="#10b981"
              />
              <Bar
                dataKey="overdue"
                name="Overdue"
                fill="#ef4444"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-[360px] items-center justify-center text-sm text-[var(--tf-muted)]">
          No workload data available
        </div>
      )}
    </Card>
  );
}
