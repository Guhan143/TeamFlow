
import {
  ListTodo,
  CheckCircle2,
  FolderKanban,
  AlertTriangle,
} from "lucide-react";

import KpiCard from "../ui/KpiCard";

const formatPercentage = (value) =>
  `${(Number(value) || 0).toFixed(1)}%`;

export default function AnalyticsOverview({ data }) {
  const tasks = data?.task_analytics || {};
  const projects = data?.project_analytics || {};

  const cards = [
    {
      title: "Total Tasks",
      value: tasks.total_tasks || 0,
      description: "Tasks within your access",
      icon: ListTodo,
    },
    {
      title: "Completed Tasks",
      value: tasks.completed_tasks || 0,
      description: `${formatPercentage(tasks.completion_rate)} completion rate`,
      icon: CheckCircle2,
    },
    {
      title: "Total Projects",
      value: projects.total_projects || 0,
      description: "Projects within your access",
      icon: FolderKanban,
    },
    {
      title: "Overdue Tasks",
      value: tasks.overdue_tasks || 0,
      description: "Tasks past their due date",
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <KpiCard key={card.title} {...card} />
      ))}
    </div>
  );
}
