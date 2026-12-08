
import {
  Activity,
  AlertTriangle,
  Clock3,
  FolderKanban,
  ListChecks,
  UsersRound,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

const numberValue = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export default function ManagerKpiCards({ stats = {} }) {
  const cards = [
    {
      title: "Total Projects",
      value: numberValue(stats.total_projects),
      description: "Projects in your workspace",
      icon: FolderKanban,
      iconColor: "primary",
    },
    {
      title: "Team Members",
      value: numberValue(stats.total_members),
      description: "Active members in your teams",
      icon: UsersRound,
      iconColor: "success",
    },
    {
      title: "Total Tasks",
      value: numberValue(stats.total_tasks),
      description: "Tasks across your projects",
      icon: ListChecks,
      iconColor: "primary",
    },
    {
      title: "Pending Reviews",
      value: numberValue(stats.review_tasks),
      description: "Tasks waiting for review",
      icon: Clock3,
      iconColor: "warning",
    },
    {
      title: "In Progress",
      value: numberValue(stats.in_progress_tasks),
      description: "Tasks currently in progress",
      icon: Activity,
      iconColor: "info",
    },
    {
      title: "Overdue Tasks",
      value: numberValue(stats.overdue_tasks),
      description: "Tasks past their deadline",
      icon: AlertTriangle,
      iconColor: "danger",
    },
  ];

  return (
    <section>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {cards.map((card) => (
          <KpiCard key={card.title} {...card} />
        ))}
      </div>
    </section>
  );
}
