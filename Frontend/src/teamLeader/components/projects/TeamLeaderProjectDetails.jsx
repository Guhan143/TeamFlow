import {
  CalendarDays,
  CheckCircle2,
  FolderKanban,
  UsersRound,
  Flag,
  X,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import ProgressBar from "../../../components/ui/ProgressBar";

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
};

const formatLabel = (value) => {
  if (!value) return "Unknown";

  return String(value)
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .trim();

const getStatusVariant = (status) => {
  const value = normalize(status);

  if (value === "completed") return "success";
  if (value === "cancelled") return "danger";
  if (value === "on hold") return "warning";
  if (value === "active" || value === "in progress") return "info";

  return "neutral";
};

const getPriorityVariant = (priority) => {
  const value = normalize(priority);

  if (value === "critical" || value === "high") return "danger";
  if (value === "medium") return "info";
  if (value === "low") return "success";

  return "neutral";
};

export default function TeamLeaderProjectDetails({
  project,
  onClose,
}) {
  if (!project) return null;

  const projectName =
    project.name ||
    project.title ||
    project.project_name ||
    "Untitled Project";

  const progress = Math.min(
    100,
    Math.max(0, Number(project.progress) || 0)
  );

  const status = project.status || "planning";
  const priority = project.priority || "medium";

  const teamNames = [
    ...(Array.isArray(project.teams) ? project.teams : []),
  ]
    .map((team) =>
      typeof team === "string"
        ? team
        : team?.name
    )
    .filter(Boolean);

  const directTeamName =
    typeof project.team === "string"
      ? project.team
      : project.team?.name;

  const displayedTeams = [
    ...new Set([
      ...teamNames,
      ...(directTeamName ? [directTeamName] : []),
      ...(project.team_name ? [project.team_name] : []),
    ]),
  ];

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 backdrop-blur-sm">
      <button
        type="button"
        aria-label="Close project details"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <div className="tf-anim-fade relative z-10 flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-[var(--tf-border)] bg-[var(--tf-bg)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--tf-muted)]">
              Project Details
            </p>

            <h2 className="mt-1 text-lg font-bold text-[var(--tf-text)]">
              {projectName}
            </h2>
          </div>

          <Button variant="ghost" onClick={onClose}>
            <X size={19} />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Overview */}
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
                  <FolderKanban size={22} />
                </div>

                <div className="min-w-0">
                  <h3 className="font-bold text-[var(--tf-text)]">
                    {projectName}
                  </h3>

                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    {project.project_code ||
                      project.code ||
                      "No project code"}
                  </p>
                </div>
              </div>

              <Badge variant={getStatusVariant(status)}>
                {formatLabel(status)}
              </Badge>
            </div>

            <p className="mt-5 text-sm leading-6 text-[var(--tf-muted)]">
              {project.description ||
                "No project description available."}
            </p>
          </Card>

          {/* Information */}
          <Card>
            <h3 className="text-sm font-bold text-[var(--tf-text)]">
              Project Information
            </h3>

            <div className="mt-5 space-y-5">
              <div className="flex items-start gap-3">
                <UsersRound
                  size={18}
                  className="mt-0.5 text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Assigned Team
                  </p>

                  {displayedTeams.length > 0 ? (
                    displayedTeams.map((name) => (
                      <p
                        key={name}
                        className="mt-1 text-sm font-semibold text-[var(--tf-text)]"
                      >
                        {name}
                      </p>
                    ))
                  ) : (
                    <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                      Your assigned team
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarDays
                  size={18}
                  className="mt-0.5 text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Project Duration
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                    {formatDate(project.start_date || project.startDate)}
                    {" — "}
                    {formatDate(
                      project.end_date ||
                        project.deadline ||
                        project.due_date ||
                        project.endDate
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Flag
                  size={18}
                  className="mt-0.5 text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Priority
                  </p>

                  <div className="mt-1">
                    <Badge variant={getPriorityVariant(priority)}>
                      {formatLabel(priority)}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2
                  size={18}
                  className="mt-0.5 text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Project Status
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                    {formatLabel(status)}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Progress */}
          <Card>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-[var(--tf-text)]">
                Project Progress
              </h3>

              <span className="text-lg font-bold text-[var(--tf-text)]">
                {progress}%
              </span>
            </div>

            <div className="mt-4">
              <ProgressBar
                value={progress}
                color="success"
                height="h-3"
              />
            </div>

            <p className="mt-3 text-xs text-[var(--tf-muted)]">
              Monitor your team's overall project progress here.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}