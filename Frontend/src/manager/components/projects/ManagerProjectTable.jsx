
import { useEffect, useState } from "react";
import { Eye, FolderKanban } from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import ProgressBar from "../../../components/ui/ProgressBar";
import DataTable from "../../../components/ui/DataTable/DataTable";

import { getTeams } from "../../../services/teamService";

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

const statusVariants = {
  active: "success",
  "in progress": "info",
  completed: "success",
  planning: "info",
  "on hold": "warning",
  cancelled: "danger",
};

const priorityVariants = {
  low: "neutral",
  medium: "info",
  high: "warning",
  critical: "danger",
  urgent: "danger",
};

const formatLabel = (value) => {
  if (!value) return "Unknown";

  return String(value)
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const getId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    value = value.id || value._id;
  }

  return String(value || "");
};

const extractTeams = (response) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;

  const items =
    data?.items ||
    data?.teams ||
    data?.data?.items ||
    data?.data?.teams ||
    [];

  return Array.isArray(items) ? items : [];
};

const getProjectTeamIds = (project) => {
  const teamIds = project?.team_ids || project?.teams || [];

  if (!Array.isArray(teamIds)) return [];

  return teamIds.map(getId).filter(Boolean);
};

export default function ManagerProjectTable({
  projects = [],
  loading = false,
  error = "",
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  onPageChange,
  onRetry,
  onView,
}) {
  const [teams, setTeams] = useState([]);
  const [teamsLoading, setTeamsLoading] = useState(true);

  // -------------------------------------
  // Fetch Teams
  // -------------------------------------

  useEffect(() => {
    let isMounted = true;

    const loadTeams = async () => {
      try {
        setTeamsLoading(true);

        const response = await getTeams({
          is_active: true,
          skip: 0,
          limit: 100,
        });

        if (isMounted) {
          setTeams(extractTeams(response));
        }
      } catch (error) {
        console.error("Manager project teams error:", error);

        if (isMounted) {
          setTeams([]);
        }
      } finally {
        if (isMounted) {
          setTeamsLoading(false);
        }
      }
    };

    loadTeams();

    return () => {
      isMounted = false;
    };
  }, []);

  // -------------------------------------
  // Resolve Project Team Leaders
  // -------------------------------------

  const getProjectTeamLeader = (project) => {
    const projectTeamIds = getProjectTeamIds(project);

    if (!projectTeamIds.length) {
      return (
        project.team_leader?.name ||
        project.team_leader_name ||
        project.leader_name ||
        "Not assigned"
      );
    }

    const assignedTeams = teams.filter((team) =>
      projectTeamIds.includes(getId(team.id || team._id))
    );

    const leaders = [
      ...new Set(
        assignedTeams
          .map(
            (team) =>
              team.team_leader?.name ||
              team.team_leader?.full_name ||
              team.team_leader_name
          )
          .filter(Boolean)
      ),
    ];

    if (leaders.length) {
      return leaders.join(", ");
    }

    // Use a direct project field as a fallback.
    return (
      project.team_leader?.name ||
      project.team_leader_name ||
      project.leader_name ||
      (teamsLoading ? "Loading..." : "Not assigned")
    );
  };

  // -------------------------------------
  // Table Columns
  // -------------------------------------

  const columns = [
    {
      key: "name",
      header: "Project",
      render: (_, project) => {
        const projectName =
          project.name ||
          project.title ||
          project.project_name ||
          project.project?.name ||
          "Untitled Project";

        const projectCode =
          project.project_code ||
          project.code ||
          project.project?.project_code ||
          "";

        return (
          <div className="flex min-w-48 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              <FolderKanban size={19} />
            </div>

            <div className="min-w-0">
              <p className="truncate font-semibold text-[var(--tf-text)]">
                {projectName}
              </p>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {projectCode || "Project"}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "team_leader",
      header: "Team Leader",
      render: (_, project) => (
        <span className="text-sm text-[var(--tf-text)]">
          {getProjectTeamLeader(project)}
        </span>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (_, project) => {
        const priority = normalize(project.priority) || "medium";

        return (
          <Badge variant={priorityVariants[priority] || "neutral"}>
            {formatLabel(priority)}
          </Badge>
        );
      },
    },
    {
      key: "progress",
      header: "Progress",
      render: (_, project) => {
        const progress = Math.min(
          100,
          Math.max(0, Number(project.progress ?? 0))
        );

        return (
          <div className="min-w-28 space-y-2">
            <ProgressBar value={progress} color="primary" />

            <p className="text-xs font-semibold text-[var(--tf-muted)]">
              {progress}%
            </p>
          </div>
        );
      },
    },
    {
      key: "start_date",
      header: "Start Date",
      render: (_, project) =>
        formatDate(project.start_date || project.startDate),
    },
    {
      key: "deadline",
      header: "Deadline",
      render: (_, project) =>
        formatDate(
          project.deadline ||
            project.end_date ||
            project.due_date ||
            project.endDate
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (_, project) => {
        const status = normalize(project.status) || "planning";

        return (
          <Badge variant={statusVariants[status] || "neutral"}>
            {formatLabel(status)}
          </Badge>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (_, project) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onView?.(project)}
        >
          <Eye size={15} />
          View
        </Button>
      ),
    },
  ];

  // -------------------------------------
  // Render
  // -------------------------------------

  return (
    <DataTable
      columns={columns}
      data={projects}
      loading={loading}
      error={error}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      totalItems={totalItems}
      onPageChange={onPageChange}
      onRetry={onRetry}
      emptyTitle="No projects found"
      emptyDescription="Projects assigned to your workspace will appear here."
      skeletonRows={5}
      minWidth="1050px"
    />
  );
}
