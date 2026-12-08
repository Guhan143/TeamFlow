
import {
  Users,
  UserCheck,
  UserX,
  ListTodo,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function ManagerMemberStats({ summary = {} }) {
  const cards = [
    {
      title: "Total Members",
      value: summary.total_members ?? 0,
      description: "Members in managed teams",
      icon: Users,
      iconColor: "primary",
    },
    {
      title: "Active Members",
      value: summary.active_members ?? 0,
      description: "Currently active accounts",
      icon: UserCheck,
      iconColor: "success",
    },
    {
      title: "Inactive Members",
      value: summary.inactive_members ?? 0,
      description: "Inactive accounts",
      icon: UserX,
      iconColor: "warning",
    },
    {
      title: "Assigned Tasks",
      value: summary.total_tasks ?? 0,
      description: "Tasks assigned in managed teams",
      icon: ListTodo,
      iconColor: "primary",
    },
    {
      title: "Completed Tasks",
      value: summary.completed_tasks ?? 0,
      description: "Completed assigned tasks",
      icon: CheckCircle2,
      iconColor: "success",
    },
    {
      title: "Overdue Tasks",
      value: summary.overdue_tasks ?? 0,
      description: "Tasks past their due date",
      icon: AlertTriangle,
      iconColor: "danger",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => (
        <KpiCard key={card.title} {...card} />
      ))}
    </div>
  );
}
