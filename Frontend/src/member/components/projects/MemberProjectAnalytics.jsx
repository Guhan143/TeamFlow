
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const STATUS_COLORS = {
  Planning: "#64748b",
  "In Progress": "#3b82f6",
  "On Hold": "#f59e0b",
  Completed: "#22c55e",
  Cancelled: "#ef4444",
};

const PRIORITY_COLORS = {
  Low: "#22c55e",
  Medium: "#3b82f6",
  High: "#f59e0b",
  Critical: "#ef4444",
};

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

const getStatus = (project) => {
  const value = normalize(project.status);

  if (value === "active" || value === "in progress") {
    return "In Progress";
  }

  if (value === "on hold") return "On Hold";
  if (value === "completed") return "Completed";
  if (value === "cancelled") return "Cancelled";

  return "Planning";
};

const getPriority = (project) => {
  const value = normalize(project.priority);

  if (value === "critical") return "Critical";
  if (value === "high") return "High";
  if (value === "low") return "Low";

  return "Medium";
};

export default function MemberProjectAnalytics({
  projects = [],
  loading = false,
}) {
  const statusNames = [
    "Planning",
    "In Progress",
    "On Hold",
    "Completed",
    "Cancelled",
  ];

  const priorityNames = [
    "Low",
    "Medium",
    "High",
    "Critical",
  ];

  const statusData = statusNames
    .map((name) => ({
      name,
      value: projects.filter(
        (project) => getStatus(project) === name
      ).length,
    }))
    .filter((item) => item.value > 0);

  const priorityData = priorityNames.map((name) => ({
    name,
    value: projects.filter(
      (project) => getPriority(project) === name
    ).length,
  }));

  if (loading) {
    return (
      <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-8 text-center text-sm text-[var(--tf-text-secondary)]">
        Loading project analytics...
      </div>
    );
  }

  if (projects.length === 0) {
    return null;
  }

  return (
    <section className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* Status Distribution */}
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5">
          <h3 className="font-semibold text-[var(--tf-text)]">
            Project Status Distribution
          </h3>

          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {statusData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={STATUS_COLORS[entry.name]}
                    />
                  ))}
                </Pie>

                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {statusData.map((item) => (
              <div
                key={item.name}
                className="flex items-center gap-2 text-xs text-[var(--tf-text-secondary)]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: STATUS_COLORS[item.name],
                  }}
                />
                {item.name}: {item.value}
              </div>
            ))}
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5">
          <h3 className="font-semibold text-[var(--tf-text)]">
            Project Priority Analysis
          </h3>

          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--tf-border)"
                />

                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />

                <Bar
                  dataKey="value"
                  name="Projects"
                  radius={[6, 6, 0, 0]}
                >
                  {priorityData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={PRIORITY_COLORS[entry.name]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Progress Overview */}
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5 xl:col-span-2">
          <h3 className="font-semibold text-[var(--tf-text)]">
            Project Progress Overview
          </h3>

          <div className="mt-5 space-y-5">
            {projects.map((project, index) => {
              const progress = Math.min(
                100,
                Math.max(0, Number(project.progress) || 0)
              );

              return (
                <div
                  key={project.id || project._id || index}
                >
                  <div className="mb-2 flex justify-between gap-3 text-sm">
                    <span className="truncate font-medium text-[var(--tf-text)]">
                      {project.name || project.title || "Untitled Project"}
                    </span>

                    <span className="shrink-0 font-semibold text-[var(--tf-text-secondary)]">
                      {progress}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[var(--tf-bg)]">
                    <div
                      className="h-full rounded-full bg-[var(--tf-primary)] transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
