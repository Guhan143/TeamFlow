
import {
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  Users,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function ManagerAnalyticsStats({ overview = {} }) {
  const tasks = overview.task_analytics || {};
  const projects = overview.project_analytics || {};

  const stats = [
    {
      title: "Total Tasks",
      value: tasks.total_tasks ?? 0,
      description: "Tasks across your projects",
      icon: ClipboardList,
      iconColor: "primary",
    },
    {
      title: "Completed Tasks",
      value: tasks.completed_tasks ?? 0,
      description: "Successfully completed",
      icon: CheckCircle2,
      iconColor: "success",
    },
    {
      title: "Active Projects",
      value: projects.in_progress_projects ?? 0,
      description: "Projects in progress",
      icon: BriefcaseBusiness,
      iconColor: "primary",
    },
    {
      title: "Team Members",
      value: overview.total_members ?? 0,
      description: "Members in your teams",
      icon: Users,
      iconColor: "primary",
    },
    {
      title: "Overdue Tasks",
      value: tasks.overdue_tasks ?? 0,
      description: "Tasks past their due date",
      icon: AlertTriangle,
      iconColor: "danger",
    },
    {
      title: "Completion Rate",
      value: `${Number(tasks.completion_rate || 0).toFixed(1)}%`,
      description: "Overall task completion",
      icon: TrendingUp,
      iconColor: "success",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {stats.map((item) => (
        <KpiCard key={item.title} {...item} />
      ))}
    </div>
  );
}
