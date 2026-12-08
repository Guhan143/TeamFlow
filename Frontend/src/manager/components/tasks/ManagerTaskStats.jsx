
import {
  ClipboardList,
  Clock3,
  CheckCircle2,
  AlertCircle,
  Eye,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function ManagerTaskStats({ stats }) {
  const cards = [
    {
      title: "Tasks",
      value: stats.total,
      description: "Tasks on this page",
      icon: ClipboardList,
      iconColor: "primary",
    },
    {
      title: "In Progress",
      value: stats.inProgress,
      description: "Currently being worked on",
      icon: Clock3,
      iconColor: "primary",
    },
    {
      title: "Awaiting Review",
      value: stats.review,
      description: "Submitted for approval",
      icon: Eye,
      iconColor: "warning",
    },
    {
      title: "Completed",
      value: stats.completed,
      description: "Successfully completed",
      icon: CheckCircle2,
      iconColor: "success",
    },
    {
      title: "Overdue",
      value: stats.overdue,
      description: "Past their deadline",
      icon: AlertCircle,
      iconColor: "danger",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => (
        <KpiCard
          key={card.title}
          title={card.title}
          value={card.value}
          description={card.description}
          icon={card.icon}
          iconColor={card.iconColor}
        />
      ))}
    </div>
  );
}
