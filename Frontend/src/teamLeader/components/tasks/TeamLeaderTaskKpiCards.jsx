
import {
  ListTodo,
  CircleDashed,
  Clock3,
  Eye,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

const isOverdue = (task) => {
  if (!task?.due_date) return false;

  return (
    new Date(task.due_date) < new Date() &&
    !["completed", "cancelled"].includes(task.status)
  );
};

export default function TeamLeaderTaskKpiCards({ tasks = [] }) {
  const count = (status) =>
    tasks.filter((task) => task.status === status).length;

  const cards = [
    {
      title: "Total Tasks",
      value: tasks.length,
      description: "Tasks across your teams",
      icon: ListTodo,
      iconColor: "primary",
    },
    {
      title: "To Do",
      value: count("todo"),
      description: "Not yet started",
      icon: CircleDashed,
      iconColor: "secondary",
    },
    {
      title: "In Progress",
      value: count("in_progress"),
      description: "Currently being worked on",
      icon: Clock3,
      iconColor: "info",
    },
    {
      title: "In Review",
      value: count("review"),
      description: "Waiting for review",
      icon: Eye,
      iconColor: "warning",
    },
    {
      title: "Completed",
      value: count("completed"),
      description: "Successfully completed",
      icon: CheckCircle2,
      iconColor: "success",
    },
    {
      title: "Overdue",
      value: tasks.filter(isOverdue).length,
      description: "Past the due date",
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
