
import {
  FolderKanban,
  CircleCheck,
  CirclePause,
  Activity,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

const normalizeStatus = (status) =>
  String(status || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

export default function ManagerProjectStats({ projects = [], total = 0 }) {
  const active = projects.filter((project) =>
    ["active", "in progress"].includes(normalizeStatus(project.status))
  ).length;

  const completed = projects.filter(
    (project) => normalizeStatus(project.status) === "completed"
  ).length;

  const onHold = projects.filter(
    (project) => normalizeStatus(project.status) === "on hold"
  ).length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Total Projects"
        value={total}
        description="Projects in your workspace"
        icon={FolderKanban}
        iconColor="primary"
      />

      <KpiCard
        title="Active Projects"
        value={active}
        description="Currently active projects"
        icon={Activity}
        iconColor="success"
      />

      <KpiCard
        title="Completed Projects"
        value={completed}
        description="Successfully completed projects"
        icon={CircleCheck}
        iconColor="success"
      />

      <KpiCard
        title="On Hold"
        value={onHold}
        description="Projects currently paused"
        icon={CirclePause}
        iconColor="warning"
      />
    </div>
  );
}
