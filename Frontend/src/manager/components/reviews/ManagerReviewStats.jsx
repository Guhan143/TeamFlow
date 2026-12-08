
import {
  ClipboardCheck,
  Clock3,
  CheckCircle2,
  MessageSquareWarning,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function ManagerReviewStats({ stats = {} }) {
  const cards = [
    {
      title: "Pending Review",
      value: stats.pending ?? 0,
      description: "Tasks waiting for review",
      icon: Clock3,
      iconColor: "warning",
    },
    {
      title: "Approved Tasks",
      value: stats.approved ?? 0,
      description: "Tasks marked completed",
      icon: CheckCircle2,
      iconColor: "success",
    },
    {
      title: "Changes Requested",
      value: stats.changesRequested ?? 0,
      description: "Tasks requiring updates",
      icon: MessageSquareWarning,
      iconColor: "danger",
    },
    {
      title: "Total Submissions",
      value: stats.total ?? 0,
      description: "Tasks in review-related statuses",
      icon: ClipboardCheck,
      iconColor: "primary",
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
