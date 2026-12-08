
import {
  ClipboardList,
  Circle,
  Clock3,
  Eye,
  AlertCircle,
  CheckCircle2,
  CalendarClock,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function MemberTaskStats({ stats = {}, loading = false }) {
  const cards = [
    {
      title: "Total Tasks",
      value: stats.total ?? 0,
      description: "Tasks assigned to you",
      icon: ClipboardList,
      iconColor: "primary",
    },
    {
      title: "To Do",
      value: stats.todo ?? 0,
      description: "Waiting to be started",
      icon: Circle,
      iconColor: "primary",
    },
    {
      title: "In Progress",
      value: stats.inProgress ?? 0,
      description: "Currently being worked on",
      icon: Clock3,
      iconColor: "warning",
    },
    {
      title: "In Review",
      value: stats.review ?? 0,
      description: "Submitted for review",
      icon: Eye,
      iconColor: "primary",
    },
    {
      title: "Changes Requested",
      value: stats.changesRequested ?? 0,
      description: "Needs further updates",
      icon: AlertCircle,
      iconColor: "danger",
    },
    {
      title: "Completed",
      value: stats.completed ?? 0,
      description: "Approved tasks",
      icon: CheckCircle2,
      iconColor: "success",
    },
    {
      title: "Overdue",
      value: stats.overdue ?? 0,
      description: "Past their due date",
      icon: CalendarClock,
      iconColor: "danger",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <KpiCard
          key={card.title}
          {...card}
          value={loading ? "—" : card.value}
        />
      ))}
    </div>
  );
}
