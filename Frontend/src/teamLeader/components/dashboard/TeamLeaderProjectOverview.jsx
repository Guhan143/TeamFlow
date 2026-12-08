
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

import { FolderKanban } from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import EmptyState from "../../../components/ui/EmptyState";
import SectionHeader from "../../../components/ui/SectionHeader";

const PROJECT_STATUS_CONFIG = [
  { key: "active_projects", label: "In Progress", color: "#3B82F6" },
  { key: "completed_projects", label: "Completed", color: "#10B981" },
  { key: "on_hold_projects", label: "On Hold", color: "#F59E0B" },
  { key: "cancelled_projects", label: "Cancelled", color: "#EF4444" },
];

const numberValue = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export default function TeamLeaderProjectOverview({
  projectSummary = {},
}) {
  const totalProjects = numberValue(projectSummary.total_projects);

  const chartData = PROJECT_STATUS_CONFIG.map((status) => ({
    name: status.label,
    value: numberValue(projectSummary[status.key]),
    fill: status.color,
  }));

  const knownStatuses = chartData.reduce(
    (total, item) => total + item.value,
    0,
  );

  // The backend does not return a separate planning count.
  // Show the remaining projects as Planning / Other.
  const remainingProjects = Math.max(totalProjects - knownStatuses, 0);

  const data = [
    ...chartData.filter((item) => item.value > 0),
    ...(remainingProjects > 0
      ? [{
          name: "Planning / Other",
          value: remainingProjects,
          fill: "#94A3B8",
        }]
      : []),
  ];

  const statusCards = [
    ...chartData,
    ...(remainingProjects > 0
      ? [{
          name: "Planning / Other",
          value: remainingProjects,
          fill: "#94A3B8",
        }]
      : []),
  ];

  return (
    <Card className="min-w-0">
      <SectionHeader
        title="Project Overview"
        description="Status of projects assigned to your team."
        icon={FolderKanban}
      />

      {totalProjects === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects assigned"
          description="Projects assigned to your team will appear here."
        />
      ) : (
        <div className="space-y-5 py-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-sm text-[var(--tf-muted)]">
                Total Projects
              </p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--tf-text)]">
                {totalProjects}
              </p>
            </div>

            <Badge variant="info">My Workspace</Badge>
          </div>

          <div className="h-[220px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 8, right: 8, left: -18, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="var(--tf-border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="name"
                  tick={{ fill: "var(--tf-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "var(--tf-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  contentStyle={{
                    background: "var(--tf-surface)",
                    border: "1px solid var(--tf-border)",
                    borderRadius: "12px",
                    color: "var(--tf-text)",
                  }}
                />

                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {data.map((item) => (
                    <Cell key={item.name} fill={item.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {statusCards.map((item) => (
              <div
                key={item.name}
                className="flex items-center gap-2 rounded-xl border border-[var(--tf-border)] p-3"
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.fill }}
                />

                <div className="min-w-0">
                  <p className="truncate text-xs text-[var(--tf-muted)]">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-lg font-semibold text-[var(--tf-text)]">
                    {item.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
