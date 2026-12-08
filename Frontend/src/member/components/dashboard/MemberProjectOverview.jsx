
import { FolderKanban, ArrowUpRight } from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import EmptyState from "../../../components/ui/EmptyState";
import ProgressBar from "../../../components/ui/ProgressBar";
import SectionHeader from "../../../components/ui/SectionHeader";

const getStatusVariant = (status) => {
  const value = String(status || "").toLowerCase();

  if (value === "completed") return "success";
  if (value === "on_hold") return "warning";
  if (value === "cancelled") return "danger";
  if (value === "active" || value === "in_progress") return "info";

  return "neutral";
};

export default function MemberProjectOverview({ projects = [] }) {
  return (
    <Card className="min-w-0">
      <SectionHeader
        title="My Projects"
        description="Projects assigned to you and their progress."
        icon={FolderKanban}
      />

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects assigned"
          description="Projects assigned to you will appear here."
        />
      ) : (
        <div className="divide-y divide-[var(--tf-border)]">
          {projects.map((project) => {
            const progress = Math.min(
              100,
              Math.max(0, Number(project.progress) || 0),
            );

            return (
              <div key={project.id} className="space-y-3 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-[var(--tf-text)]">
                      {project.name}
                    </h3>

                    <p className="mt-1 text-xs text-[var(--tf-muted)]">
                      {project.code || "Project"}
                      {project.team_name ? ` • ${project.team_name}` : ""}
                    </p>
                  </div>

                  <Badge variant={getStatusVariant(project.status)}>
                    {String(project.status || "Planning").replaceAll("_", " ")}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-[var(--tf-muted)]">
                    Project progress
                  </span>

                  <span className="text-sm font-semibold tabular-nums text-[var(--tf-text)]">
                    {progress}%
                  </span>
                </div>

                <ProgressBar
                  value={progress}
                  color="primary"
                  showLabel={false}
                  height="h-2"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--tf-muted)]">
                  <span>
                    {project.completed_tasks ?? 0} of{" "}
                    {project.total_tasks ?? 0} tasks completed
                  </span>

                  {project.deadline && (
                    <span>Due: {project.deadline}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
