import {
  ListTodo,
  CheckCircle2,
  FolderKanban,
  AlertTriangle,
} from "lucide-react";

import Card from "../ui/Card";

const numberFormat = new Intl.NumberFormat("en-IN");

const formatNumber = (value) => numberFormat.format(Number(value) || 0);

const formatPercentage = (value) => `${(Number(value) || 0).toFixed(1)}%`;

function OverviewCard({ title, value, description, icon: Icon, color }) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-[var(--tf-muted)]">{title}</p>

          <h3 className="mt-3 text-3xl font-bold tracking-tight text-[var(--tf-text)]">
            {formatNumber(value)}
          </h3>

          <p className="mt-3 text-xs text-[var(--tf-muted)]">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </Card>
  );
}

export default function AnalyticsOverview({ data }) {
  const tasks = data?.task_analytics || {};
  const projects = data?.project_analytics || {};

  const cards = [
    {
      title: "Total Tasks",
      value: tasks.total_tasks,
      description: "Tasks within your access",
      icon: ListTodo,
      color: "bg-sky-500/10 text-sky-500",
    },
    {
      title: "Completed Tasks",
      value: tasks.completed_tasks,
      description: `${formatPercentage(tasks.completion_rate)} completion rate`,
      icon: CheckCircle2,
      color: "bg-emerald-500/10 text-emerald-500",
    },
    {
      title: "Total Projects",
      value: projects.total_projects,
      description: "Projects within your access",
      icon: FolderKanban,
      color: "bg-violet-500/10 text-violet-500",
    },
    {
      title: "Overdue Tasks",
      value: tasks.overdue_tasks,
      description: "Tasks past their due date",
      icon: AlertTriangle,
      color: "bg-red-500/10 text-red-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <OverviewCard key={card.title} {...card} />
      ))}
    </div>
  );
}
