
import {
  ClipboardList,
  Circle,
  Clock,
  Eye,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import KpiCard from "../ui/KpiCard";

const cards = [
  {
    key: "total",
    title: "Total Tasks",
    description: "All tasks in the system",
    icon: ClipboardList,
    iconColor: "primary",
  },
  {
    key: "todo",
    title: "To Do",
    description: "Tasks waiting to be started",
    icon: Circle,
    iconColor: "primary",
  },
  {
    key: "in_progress",
    title: "In Progress",
    description: "Tasks currently being worked on",
    icon: Clock,
    iconColor: "primary",
  },
  {
    key: "review",
    title: "In Review",
    description: "Tasks awaiting review and approval",
    icon: Eye,
    iconColor: "warning",
  },
  {
    key: "completed",
    title: "Completed",
    description: "Tasks successfully completed",
    icon: CheckCircle2,
    iconColor: "success",
  },
  {
    key: "overdue",
    title: "Overdue",
    description: "Incomplete tasks past their due date",
    icon: AlertCircle,
    iconColor: "danger",
  },
];

export default function TaskStats({ tasks = [], total = 0 }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const stats = {
    total,

    todo: tasks.filter((task) => task.status === "todo").length,

    in_progress: tasks.filter(
      (task) => task.status === "in_progress",
    ).length,

    review: tasks.filter(
      (task) => task.status === "review",
    ).length,

    completed: tasks.filter(
      (task) => task.status === "completed",
    ).length,

    overdue: tasks.filter((task) => {
      if (!task.due_date) return false;

      const dueDate = new Date(task.due_date);

      return (
        !Number.isNaN(dueDate.getTime()) &&
        dueDate < today &&
        !["completed", "cancelled"].includes(task.status)
      );
    }).length,
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      {cards.map(({ key, title, description, icon, iconColor }) => (
        <KpiCard
          key={key}
          title={title}
          value={stats[key]}
          description={description}
          icon={icon}
          iconColor={iconColor}
        />
      ))}
    </div>
  );
}
