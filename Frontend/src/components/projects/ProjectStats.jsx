
import {
  FolderKanban,
  Clock3,
  CircleCheck,
  AlertTriangle,
} from "lucide-react";

import KpiCard from "../ui/KpiCard";

const ProjectStats = ({ stats = {} }) => {
  const items = [
    {
      title: "Total Projects",
      value: stats.totalProjects ?? 0,
      description: "All accessible projects",
      icon: FolderKanban,
      iconColor: "primary",
    },
    {
      title: "In Progress",
      value: stats.inProgress ?? 0,
      description: "Currently active projects",
      icon: Clock3,
      iconColor: "warning",
    },
    {
      title: "Completed",
      value: stats.completed ?? 0,
      description: "Successfully completed",
      icon: CircleCheck,
      iconColor: "success",
    },
    {
      title: "Overdue",
      value: stats.overdue ?? 0,
      description: "Past their deadlines",
      icon: AlertTriangle,
      iconColor: "danger",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <KpiCard
          key={item.title}
          title={item.title}
          value={item.value}
          description={item.description}
          icon={item.icon}
          iconColor={item.iconColor}
        />
      ))}
    </div>
  );
};

export default ProjectStats;
