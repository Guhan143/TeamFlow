import { useState } from "react";

import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  FolderKanban,
  Users,
  Flag,
  CircleCheck,
  AlertTriangle,
  UserRound,
  Activity,
  Target,
  Sparkles,
} from "lucide-react";

import Button from "../ui/Button";
import Card from "../ui/Card";
import Badge from "../ui/Badge";
import ProgressBar from "../ui/ProgressBar";

import ProjectSkillMatching from "./ProjectSkillMatching";
import ActivityTimeline from "../activities/ActivityTimeline";
import CommentSection from "../comments/CommentSection";

// --------------------------------------------------
// Configurations
// --------------------------------------------------

const statusConfig = {
  planning: { label: "Planning", variant: "info" },
  in_progress: { label: "In Progress", variant: "success" },
  on_hold: { label: "On Hold", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "danger" },
};

const priorityConfig = {
  low: { label: "Low", variant: "neutral" },
  medium: { label: "Medium", variant: "info" },
  high: { label: "High", variant: "warning" },
  critical: { label: "Critical", variant: "danger" },
};

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const getId = (item) => {
  if (item === null || item === undefined) return "";

  if (typeof item === "string" || typeof item === "number") {
    return String(item);
  }

  if (typeof item === "object") {
    const value =
      item.id ??
      item._id ??
      item.user_id ??
      item.skill_id ??
      item.$oid;

    if (value && typeof value === "object") {
      return getId(value);
    }

    return value ? String(value) : "";
  }

  return "";
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "—";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getManagerName = (project, managers, currentUser) => {
  const managerId = getId(project.manager_id || project.manager);

  const matchingManager = managers.find(
    (manager) => getId(manager) === managerId
  );

  const isCurrentManager = getId(currentUser) === managerId;

  return (
    project.manager_name ||
    project.manager?.full_name ||
    project.manager?.name ||
    project.manager?.email ||
    matchingManager?.full_name ||
    matchingManager?.name ||
    matchingManager?.email ||
    (isCurrentManager
      ? currentUser?.full_name ||
        currentUser?.name ||
        currentUser?.email
      : null) ||
    "Manager name unavailable"
  );
};

const getSkillName = (skill, skills = []) => {
  if (skill && typeof skill === "object") {
    const directName = skill.name || skill.title;

    if (directName) return directName;
  }

  const skillId = getId(skill);

  const matchingSkill = skills.find(
    (item) => getId(item) === skillId
  );

  return (
    matchingSkill?.name ||
    matchingSkill?.title ||
    "Skill name unavailable"
  );
};

// --------------------------------------------------
// Compact stat tile
// --------------------------------------------------

const StatTile = ({
  icon: Icon,
  iconBg,
  iconColor,
  label,
  value,
  hint,
  title,
  children,
}) => (
  <Card>
    <div className="flex items-center gap-3" title={title}>
      <div className={`shrink-0 rounded-lg p-2.5 ${iconBg}`}>
        <Icon size={18} className={iconColor} />
      </div>

      <div className="min-w-0">
        <p className="truncate text-xs text-[var(--tf-muted)]">{label}</p>

        <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
          {value}
        </p>

        {hint && (
          <p className="truncate text-xs text-[var(--tf-muted)]">{hint}</p>
        )}

        {children}
      </div>
    </div>
  </Card>
);

// --------------------------------------------------
// Project Details (full page)
// --------------------------------------------------

const ProjectDetails = ({
  project,
  onBack,
  onEdit,
  onManageTeams,
  onUpdateStatus,
  onLoadSkillMatching,

  skillMatching = null,
  skillMatchingLoading = false,

  canManage = false,

  managers = [],
  skills = [],
  currentUser = null,

  showHeader = true,
}) => {
  const [showSkillMatching, setShowSkillMatching] = useState(false);

  if (!project) return null;

  const projectId = getId(project);

  const status = statusConfig[project.status] || statusConfig.planning;
  const priority = priorityConfig[project.priority] || priorityConfig.medium;

  const progress = Math.min(
    100,
    Math.max(0, Number(project.progress ?? 0))
  );

  const managerId = getId(project.manager_id || project.manager);
  const managerName = getManagerName(project, managers, currentUser);

  const requiredSkills =
    project.required_skill_details?.length > 0
      ? project.required_skill_details
      : project.required_skills || [];

  const teamCount = Array.isArray(project.team_ids)
    ? project.team_ids.length
    : 0;

  const remainingText =
    project.remaining_days === undefined || project.remaining_days === null
      ? null
      : project.is_overdue
        ? `${Math.abs(project.remaining_days)} days overdue`
        : project.remaining_days === 0
          ? "Due today"
          : `${project.remaining_days} days remaining`;

  const handleSkillMatching = () => {
    setShowSkillMatching(true);
    onLoadSkillMatching?.(project);
  };

  return (
    <div className="space-y-5">
      {/* Header */}

      {showHeader && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10">
              <FolderKanban size={26} className="text-[var(--tf-primary)]" />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-[var(--tf-text)]">
                Project Details
              </h1>

              <p className="mt-1 text-sm text-[var(--tf-muted)]">
                View project information, team assignments and performance.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={onBack}>
              <ArrowLeft size={16} />
              Back to Projects
            </Button>

            {canManage && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onUpdateStatus?.(project)}
                >
                  <Activity size={16} />
                  Update Status
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onEdit?.(project)}
                >
                  Edit Project
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Overview + Progress */}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2 [&>*]:h-full">
          <Card>
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10">
                <FolderKanban
                  size={24}
                  className="text-[var(--tf-primary)]"
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[var(--tf-text)]">
                    {project.name}
                  </h2>

                  <Badge variant={status.variant}>{status.label}</Badge>

                  <Badge variant={priority.variant}>
                    {priority.label} Priority
                  </Badge>

                  {project.is_overdue && (
                    <Badge variant="danger">Overdue</Badge>
                  )}
                </div>

                <p className="mt-2 text-sm leading-6 text-[var(--tf-muted)]">
                  {project.description || "No project description provided."}
                </p>
              </div>
            </div>
          </Card>
        </div>

        <div className="[&>*]:h-full">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[var(--tf-text)]">
                  Project Progress
                </h3>

                <p className="text-sm text-[var(--tf-muted)]">
                  Overall completion
                </p>
              </div>

              <span className="text-2xl font-bold text-[var(--tf-primary)]">
                {progress}%
              </span>
            </div>

            <ProgressBar value={progress} />

            {canManage && (
              <div className="mt-3 flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onUpdateStatus?.(project)}
                >
                  <Activity size={15} />
                  Change Progress
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Info tiles */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatTile
          icon={UserRound}
          iconBg="bg-blue-500/10"
          iconColor="text-blue-500"
          label="Project Manager"
          value={managerName}
          title={managerId ? `ID: ${managerId}` : undefined}
        />

        <StatTile
          icon={Users}
          iconBg="bg-cyan-500/10"
          iconColor="text-cyan-500"
          label="Assigned Teams"
          value={`${teamCount} ${teamCount === 1 ? "Team" : "Teams"}`}
        >
          {onManageTeams && canManage && (
            <button
              type="button"
              onClick={() => onManageTeams(project)}
              className="text-xs font-medium text-[var(--tf-primary)] hover:underline"
            >
              Manage Teams
            </button>
          )}
        </StatTile>

        <StatTile
          icon={Flag}
          iconBg="bg-amber-500/10"
          iconColor="text-amber-500"
          label="Priority"
          value={priority.label}
        />

        <StatTile
          icon={CalendarDays}
          iconBg="bg-emerald-500/10"
          iconColor="text-emerald-500"
          label="Start Date"
          value={formatDate(project.start_date)}
        />

        <StatTile
          icon={Clock3}
          iconBg="bg-violet-500/10"
          iconColor="text-violet-500"
          label="Deadline"
          value={formatDate(project.deadline)}
          hint={remainingText}
        />

        <StatTile
          icon={project.is_overdue ? AlertTriangle : CircleCheck}
          iconBg={project.is_overdue ? "bg-rose-500/10" : "bg-emerald-500/10"}
          iconColor={project.is_overdue ? "text-rose-500" : "text-emerald-500"}
          label="Deadline Status"
          value={project.is_overdue ? "Overdue" : "On Schedule"}
        />
      </div>

      {/* Required Skills + Skill Matching */}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="[&>*]:h-full">
          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-[var(--tf-text)]">
                  Required Skills
                </h3>

                <p className="text-sm text-[var(--tf-muted)]">
                  Skills needed to complete this project.
                </p>
              </div>

              <Badge variant="info">{requiredSkills.length} Skills</Badge>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {requiredSkills.length > 0 ? (
                requiredSkills.map((skill, index) => (
                  <Badge
                    key={getId(skill) || `required-skill-${index}`}
                    variant="info"
                  >
                    {getSkillName(skill, skills)}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-[var(--tf-muted)]">
                  No required skills assigned.
                </p>
              )}
            </div>
          </Card>
        </div>

        <div className="[&>*]:h-full">
          <Card>
            <div className="flex h-full flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="shrink-0 rounded-xl bg-violet-500/10 p-3">
                  <Sparkles size={20} className="text-violet-500" />
                </div>

                <div>
                  <h3 className="font-semibold text-[var(--tf-text)]">
                    Team Skill Matching
                  </h3>

                  <p className="text-sm text-[var(--tf-muted)]">
                    Check how well assigned teams match the required skills.
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleSkillMatching}
                loading={skillMatchingLoading}
              >
                <Target size={16} />
                Analyze Skills
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Skill Matching Results */}

      {showSkillMatching && (
        <ProjectSkillMatching
          data={skillMatching}
          loading={skillMatchingLoading}
        />
      )}

      {/* Activity + Comments */}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <ActivityTimeline projectId={projectId} />

        <CommentSection
          projectId={projectId}
          currentUser={currentUser}
        />
      </div>
    </div>
  );
};

export default ProjectDetails;