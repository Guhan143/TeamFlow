import {
  FolderKanban,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  ListTodo,
  TrendingUp,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function ManagerReportStats({ overview = {} }) {
  const data = overview ?? {};

  const stats = [
    {
      title: "Total Projects",
      value: data.total_projects ?? 0,
      description: "Projects in your scope",
      icon: FolderKanban,
      iconColor: "primary",
    },
    {
      title: "Active Projects",
      value: data.active_projects ?? 0,
      description: "Currently in progress",
      icon: TrendingUp,
      iconColor: "success",
    },
    {
      title: "Completed Projects",
      value: data.completed_projects ?? 0,
      description: "Successfully completed",
      icon: CheckCircle2,
      iconColor: "success",
    },
    {
      title: "Overdue Projects",
      value: data.overdue_projects ?? 0,
      description: "Past their deadline",
      icon: AlertTriangle,
      iconColor: "danger",
    },
    {
      title: "Total Tasks",
      value: data.total_tasks ?? 0,
      description: "Tasks across your projects",
      icon: ListTodo,
      iconColor: "primary",
    },
    {
      title: "Completed Tasks",
      value: data.completed_tasks ?? 0,
      description: "Tasks marked completed",
      icon: CheckCircle2,
      iconColor: "success",
    },
    {
      title: "Overdue Tasks",
      value: data.overdue_tasks ?? 0,
      description: "Tasks past their due date",
      icon: Clock3,
      iconColor: "danger",
    },
    {
      title: "Completion Rate",
      value: `${Number(data.completion_rate ?? 0).toFixed(1)}%`,
      description: "Overall task completion",
      icon: TrendingUp,
      iconColor: "success",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <KpiCard
          key={stat.title}
          title={stat.title}
          value={stat.value}
          description={stat.description}
          icon={stat.icon}
          iconColor={stat.iconColor}
        />
      ))}
    </div>
  );
}