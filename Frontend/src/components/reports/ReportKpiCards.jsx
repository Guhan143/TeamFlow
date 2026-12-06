
import {
  AlertTriangle,
  CheckCircle2,
  FolderKanban,
  ListTodo,
  ArrowUpRight,
} from "lucide-react";

import Card from "../ui/Card";

import { formatPercent } from "../../utils/reportUtils";

function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  iconBg,
  iconColor,
}) {
  return (
    <Card>
      <div className="group flex h-full flex-col justify-between gap-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--tf-muted)]">
              {title}
            </p>

            <p className="mt-3 text-3xl font-bold tracking-tight text-[var(--tf-text)]">
              {(value ?? 0).toLocaleString("en-IN")}
            </p>
          </div>

          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
          >
            <Icon size={21} className={iconColor} strokeWidth={1.9} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--tf-border)] pt-3">
          <p className="text-xs text-[var(--tf-muted)]">{hint}</p>
          <ArrowUpRight
            size={15}
            className="shrink-0 text-[var(--tf-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </div>
      </div>
    </Card>
  );
}

export default function ReportKpiCards({ overview }) {
  const cards = [
    {
      title: "Total Projects",
      value: overview.total_projects,
      hint: `${overview.active_projects || 0} currently active`,
      icon: FolderKanban,
      iconBg: "bg-indigo-500/10",
      iconColor: "text-indigo-500",
    },
    {
      title: "Total Tasks",
      value: overview.total_tasks,
      hint: `${overview.in_progress_tasks || 0} in progress`,
      icon: ListTodo,
      iconBg: "bg-sky-500/10",
      iconColor: "text-sky-500",
    },
    {
      title: "Completed Tasks",
      value: overview.completed_tasks,
      hint: `${formatPercent(overview.completion_rate)} completion rate`,
      icon: CheckCircle2,
      iconBg: "bg-emerald-500/10",
      iconColor: "text-emerald-500",
    },
    {
      title: "Overdue Tasks",
      value: overview.overdue_tasks,
      hint: `${overview.overdue_projects || 0} overdue projects`,
      icon: AlertTriangle,
      iconBg: "bg-rose-500/10",
      iconColor: "text-rose-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <StatCard key={card.title} {...card} />
      ))}
    </div>
  );
}
