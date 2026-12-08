
import {
  FolderKanban,
  ListChecks,
  Clock3,
  CheckCircle2,
  Activity,
  AlertTriangle,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function MemberKpiCards({ stats = {} }) {
  const cards = [
    {
      title: "My Projects",
      value: stats.total_projects ?? 0,
      description: "Projects assigned to you",
      icon: FolderKanban,
      iconColor: "primary",
    },
    {
      title: "My Tasks",
      value: stats.total_tasks ?? 0,
      description: "Total assigned tasks",
      icon: ListChecks,
      iconColor: "primary",
    },
    {
      title: "In Progress",
      value: stats.in_progress_tasks ?? 0,
      description: "Tasks you are working on",
      icon: Activity,
      iconColor: "info",
    },
    {
      title: "Pending Review",
      value: stats.review_tasks ?? 0,
      description: "Submitted tasks awaiting review",
      icon: Clock3,
      iconColor: "warning",
    },
    {
      title: "Completed",
      value: stats.completed_tasks ?? 0,
      description: "Tasks successfully completed",
      icon: CheckCircle2,
      iconColor: "success",
    },
    {
      title: "Overdue",
      value: stats.overdue_tasks ?? 0,
      description: "Tasks past their deadline",
      icon: AlertTriangle,
      iconColor: "danger",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      {cards.map((card) => (
        <KpiCard key={card.title} {...card} />
      ))}
    </div>
  );
}
