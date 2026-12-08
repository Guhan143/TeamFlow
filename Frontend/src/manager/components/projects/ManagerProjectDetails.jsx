import { useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  FolderKanban,
  UsersRound,
  UserRound,
  Code2,
  X,
  Users,
  RefreshCw,
  Save,
  Eye,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import ProgressBar from "../../../components/ui/ProgressBar";

import {
  getTeams,
  getTeamById,
} from "../../../services/teamService";

import projectService from "../../../services/projectService";

// =====================================================
// HELPERS
// =====================================================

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

const formatLabel = (value) =>
  String(value || "Unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const getTeamId = (team) =>
  String(team?.id || team?._id || "");

const getProjectTeamIds = (project) =>
  (project?.team_ids || []).map((team) =>
    String(typeof team === "object"
      ? team.id || team._id
      : team)
  ).filter(Boolean);

const tooltipStyle = {
  backgroundColor: "var(--tf-surface)",
  border: "1px solid var(--tf-border)",
  borderRadius: "10px",
  color: "var(--tf-text)",
};

// =====================================================
// COMPONENT
// =====================================================

export default function ManagerProjectDetails({
  project,
  onClose,
  onSaveProgress,
  saving = false,
  onTeamsAssigned,
}) {
  const [progress, setProgress] = useState(
    Number(project?.progress || 0)
  );

  // Team assignment states
  const [teams, setTeams] = useState([]);
  const [selectedTeamIds, setSelectedTeamIds] = useState([]);

  const [loadingTeams, setLoadingTeams] = useState(false);
  const [savingTeams, setSavingTeams] = useState(false);

  const [previewTeam, setPreviewTeam] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const [teamError, setTeamError] = useState("");
  const [teamSuccess, setTeamSuccess] = useState("");

  const [showTeamAssignment, setShowTeamAssignment] = useState(true);

  const projectId = project?.id || project?._id;

  // ---------------------------------------------------
  // RESET WHEN PROJECT CHANGES
  // ---------------------------------------------------

  useEffect(() => {
    setProgress(Number(project?.progress || 0));

    setSelectedTeamIds(getProjectTeamIds(project));

    setPreviewTeam(null);
    setTeamError("");
    setTeamSuccess("");
  }, [project]);

  // ---------------------------------------------------
  // LOAD MANAGER TEAMS
  // ---------------------------------------------------

  const loadTeams = async () => {
    try {
      setLoadingTeams(true);
      setTeamError("");

      const response = await getTeams({
        is_active: true,
        skip: 0,
        limit: 100,
      });

      setTeams(response.items || []);
    } catch (error) {
      setTeamError(
        error.response?.data?.detail ||
        "Unable to load teams. Please try again."
      );
    } finally {
      setLoadingTeams(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      loadTeams();
    }
  }, [projectId]);

  // ---------------------------------------------------
  // SELECT / UNSELECT TEAM
  // ---------------------------------------------------

  const toggleTeamSelection = (teamId) => {
    setSelectedTeamIds((previous) => {
      const exists = previous.includes(teamId);

      if (exists) {
        return previous.filter((id) => id !== teamId);
      }

      return [...previous, teamId];
    });

    setTeamSuccess("");
  };

  // ---------------------------------------------------
  // PREVIEW TEAM DETAILS
  // ---------------------------------------------------

  const handlePreviewTeam = async (teamId) => {
    try {
      setLoadingPreview(true);
      setTeamError("");
      setPreviewTeam(null);

      const response = await getTeamById(teamId);

      setPreviewTeam(response);
    } catch (error) {
      setTeamError(
        error.response?.data?.detail ||
        "Unable to load team details."
      );
    } finally {
      setLoadingPreview(false);
    }
  };

  // ---------------------------------------------------
  // SAVE PROJECT TEAM ASSIGNMENT
  // ---------------------------------------------------

  const handleSaveTeams = async () => {
    if (!projectId) return;

    try {
      setSavingTeams(true);
      setTeamError("");
      setTeamSuccess("");

      await projectService.updateProjectTeams(
        projectId,
        selectedTeamIds
      );

      setTeamSuccess("Teams assigned to the project successfully.");

      if (onTeamsAssigned) {
        await onTeamsAssigned(selectedTeamIds);
      }
    } catch (error) {
      setTeamError(
        error.response?.data?.detail ||
        "Unable to assign teams. Please try again."
      );
    } finally {
      setSavingTeams(false);
    }
  };

  // ---------------------------------------------------
  // PROJECT DATA
  // ---------------------------------------------------

  if (!project) return null;

  const projectName =
    project.name || project.title || "Untitled Project";

  const status = String(
    project.status || "planning"
  ).toLowerCase();

  const selectedCount = selectedTeamIds.length;

  // Team Leaders come from the assigned teams,
  // not from the project document itself.
  const selectedTeams = teams.filter((team) =>
    selectedTeamIds.includes(getTeamId(team))
  );

  const teamLeaderNames = [
    ...new Set(
      selectedTeams
        .map(
          (team) =>
            team.team_leader?.name ||
            team.team_leader_name
        )
        .filter(Boolean)
    ),
  ];

  // ---------------------------------------------------
  // CHART DATA
  // ---------------------------------------------------

  const currentProgress = Math.min(
    100,
    Math.max(0, Number(progress || 0))
  );

  const progressChartData = [
    { name: "Completed", value: currentProgress },
    { name: "Remaining", value: 100 - currentProgress },
  ];

  const teamChartData = selectedTeams.map((team) => ({
    name: team.name || "Unnamed Team",
    members: Number(
      team.member_count ??
      team.members?.length ??
      team.member_ids?.length ??
      0
    ),
  }));

  const totalTeamMembers = teamChartData.reduce(
    (total, team) => total + team.members,
    0
  );

  const originalTeamIds = getProjectTeamIds(project);

  const hasTeamChanges =
    [...selectedTeamIds].sort().join(",") !==
    [...originalTeamIds].sort().join(",");

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 backdrop-blur-sm">
      <button
        type="button"
        aria-label="Close project details"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <div className="tf-anim-fade relative z-10 flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-[var(--tf-border)] bg-[var(--tf-bg)] shadow-2xl">

        {/* =========================================
            HEADER
        ========================================= */}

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

        {/* =========================================
            CONTENT
        ========================================= */}

        <div className="flex-1 space-y-5 overflow-y-auto p-5">

          {/* PROJECT OVERVIEW */}

          <Card>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
                  <FolderKanban size={22} />
                </div>

                <div>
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

              <Badge
                variant={
                  status === "completed"
                    ? "success"
                    : status === "on_hold"
                      ? "warning"
                      : status === "cancelled"
                        ? "danger"
                        : "info"
                }
              >
                {formatLabel(status)}
              </Badge>
            </div>

            <p className="mt-5 text-sm leading-6 text-[var(--tf-muted)]">
              {project.description ||
                "No project description available."}
            </p>
          </Card>

          {/* PROJECT INFORMATION */}

          <Card>
            <h3 className="text-sm font-bold text-[var(--tf-text)]">
              Project Information
            </h3>

            <div className="mt-4 space-y-4">

              <div className="flex items-start gap-3">
                <UsersRound
                  size={18}
                  className="mt-0.5 text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    {teamLeaderNames.length > 1
                      ? "Team Leaders"
                      : "Team Leader"}
                  </p>

                  <div className="mt-1">
                    {teamLeaderNames.length > 0 ? (
                      teamLeaderNames.map((name) => (
                        <p
                          key={name}
                          className="text-sm font-semibold text-[var(--tf-text)]"
                        >
                          {name}
                        </p>
                      ))
                    ) : (
                      <p className="text-sm font-semibold text-[var(--tf-text)]">
                        Not assigned
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <CalendarDays
                  size={18}
                  className="text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Project Duration
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                    {formatDate(project.start_date)} —{" "}
                    {formatDate(project.end_date || project.deadline)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <CheckCircle2
                  size={18}
                  className="text-[var(--tf-muted)]"
                />

                <div>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Priority
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[var(--tf-text)]">
                    {formatLabel(project.priority)}
                  </p>
                </div>
              </div>

            </div>
          </Card>

          {/* PROJECT PROGRESS */}

          <Card>
            <h3 className="text-sm font-bold text-[var(--tf-text)]">
              Project Progress
            </h3>

            <div className="mt-4">
              <div className="mb-2 flex justify-between">
                <span className="text-xs text-[var(--tf-muted)]">
                  Completion
                </span>

                <span className="text-sm font-bold text-[var(--tf-text)]">
                  {progress}%
                </span>
              </div>

              <ProgressBar
                value={progress}
                color="success"
                height="h-3"
              />
            </div>

            {projectId && (
              <div className="mt-5 space-y-3">
                <label
                  htmlFor="manager-project-progress"
                  className="block text-xs font-semibold text-[var(--tf-text)]"
                >
                  Update progress
                </label>

                <input
                  id="manager-project-progress"
                  type="range"
                  min="0"
                  max="100"
                  value={progress}
                  onChange={(event) =>
                    setProgress(Number(event.target.value))
                  }
                  className="w-full accent-[var(--tf-primary)]"
                />

                <Button
                  className="w-full"
                  loading={saving}
                  disabled={
                    saving ||
                    progress === Number(project.progress || 0)
                  }
                  onClick={() =>
                    onSaveProgress(projectId, progress)
                  }
                >
                  Save Progress
                </Button>
              </div>
            )}
          </Card>

          {/* =========================================
              PROJECT PERFORMANCE CHARTS
          ========================================= */}

          <Card>
            <div className="mb-5">
              <h3 className="text-sm font-bold text-[var(--tf-text)]">
                Project Performance
              </h3>
              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Current project progress and team allocation
              </p>
            </div>

            {/* SUMMARY CARDS */}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--tf-bg)] p-3">
                <p className="text-xs text-[var(--tf-muted)]">
                  Assigned Teams
                </p>
                <p className="mt-2 text-2xl font-bold text-[var(--tf-text)]">
                  {selectedCount}
                </p>
              </div>

              <div className="rounded-xl bg-[var(--tf-bg)] p-3">
                <p className="text-xs text-[var(--tf-muted)]">
                  Team Member Assignments
                </p>
                <p className="mt-2 text-2xl font-bold text-[var(--tf-text)]">
                  {totalTeamMembers}
                </p>
              </div>
            </div>

            {/* PROJECT COMPLETION CHART */}

            <div className="mt-6 rounded-xl border border-[var(--tf-border)] p-4">
              <h4 className="text-sm font-semibold text-[var(--tf-text)]">
                Project Completion
              </h4>

              <div className="relative mt-3 h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={progressChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={85}
                      paddingAngle={3}
                      startAngle={90}
                      endAngle={-270}
                      stroke="none"
                    >
                      <Cell fill="var(--tf-primary)" />
                      <Cell fill="var(--tf-border)" />
                    </Pie>

                    <Tooltip
                      formatter={(value) => [`${value}%`, ""]}
                      contentStyle={tooltipStyle}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-3xl font-bold text-[var(--tf-text)]">
                    {currentProgress}%
                  </p>
                  <p className="text-xs text-[var(--tf-muted)]">
                    Completed
                  </p>
                </div>
              </div>

              <div className="flex justify-center gap-5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--tf-primary)]" />
                  <span className="text-[var(--tf-muted)]">
                    Completed
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--tf-border)]" />
                  <span className="text-[var(--tf-muted)]">
                    Remaining
                  </span>
                </div>
              </div>
            </div>

            {/* TEAM DISTRIBUTION CHART */}

            <div className="mt-5 rounded-xl border border-[var(--tf-border)] p-4">
              <h4 className="text-sm font-semibold text-[var(--tf-text)]">
                Team Member Distribution
              </h4>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Member count across assigned teams
              </p>

              {teamChartData.length > 0 ? (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={teamChartData}
                      layout="vertical"
                      margin={{
                        top: 5,
                        right: 15,
                        left: 5,
                        bottom: 5,
                      }}
                    >
                      <CartesianGrid
                        stroke="var(--tf-border)"
                        strokeDasharray="3 3"
                        horizontal={false}
                      />

                      <XAxis
                        type="number"
                        allowDecimals={false}
                        stroke="var(--tf-muted)"
                        tick={{ fontSize: 11 }}
                      />

                      <YAxis
                        type="category"
                        dataKey="name"
                        width={110}
                        stroke="var(--tf-muted)"
                        tick={{ fontSize: 11 }}
                      />

                      <Tooltip
                        formatter={(value) => [value, "Members"]}
                        contentStyle={tooltipStyle}
                      />

                      <Bar
                        dataKey="members"
                        name="Members"
                        fill="var(--tf-primary)"
                        radius={[0, 6, 6, 0]}
                        barSize={22}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-40 items-center justify-center text-center text-xs text-[var(--tf-muted)]">
                  Assign a team to view member distribution.
                </div>
              )}
            </div>
          </Card>

          {/* =========================================
              TEAM ASSIGNMENT
          ========================================= */}

          <Card>

            <button
              type="button"
              onClick={() =>
                setShowTeamAssignment((previous) => !previous)
              }
              className="flex w-full items-center justify-between text-left"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[var(--tf-primary)]/10 p-2.5 text-[var(--tf-primary)]">
                  <Users size={20} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[var(--tf-text)]">
                    Team Assignment
                  </h3>

                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    {selectedCount} team
                    {selectedCount !== 1 ? "s" : ""} selected
                  </p>
                </div>
              </div>

              {showTeamAssignment ? (
                <ChevronUp size={18} className="text-[var(--tf-muted)]" />
              ) : (
                <ChevronDown size={18} className="text-[var(--tf-muted)]" />
              )}
            </button>

            {showTeamAssignment && (
              <div className="mt-5 space-y-4">

                {/* TEAM LIST HEADER */}

                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--tf-text)]">
                    Available Teams
                  </p>

                  <button
                    type="button"
                    onClick={loadTeams}
                    disabled={loadingTeams}
                    className="flex items-center gap-1.5 text-xs font-semibold text-[var(--tf-primary)] disabled:opacity-50"
                  >
                    <RefreshCw
                      size={13}
                      className={loadingTeams ? "animate-spin" : ""}
                    />
                    Refresh
                  </button>
                </div>

                {/* ERROR MESSAGE */}

                {teamError && (
                  <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-500">
                    {teamError}
                  </div>
                )}

                {/* SUCCESS MESSAGE */}

                {teamSuccess && (
                  <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-xs text-green-600">
                    {teamSuccess}
                  </div>
                )}

                {/* LOADING */}

                {loadingTeams && (
                  <div className="py-8 text-center text-sm text-[var(--tf-muted)]">
                    Loading available teams...
                  </div>
                )}

                {/* EMPTY STATE */}

                {!loadingTeams && teams.length === 0 && (
                  <div className="rounded-xl border border-dashed border-[var(--tf-border)] p-6 text-center">
                    <Users
                      size={26}
                      className="mx-auto text-[var(--tf-muted)]"
                    />

                    <p className="mt-3 text-sm font-semibold text-[var(--tf-text)]">
                      No teams available
                    </p>

                    <p className="mt-1 text-xs text-[var(--tf-muted)]">
                      Create or assign a team before assigning it to this project.
                    </p>
                  </div>
                )}

                {/* TEAM SELECTION */}

                {!loadingTeams && teams.length > 0 && (
                  <div className="space-y-2">
                    {teams.map((team) => {
                      const teamId = getTeamId(team);
                      const selected =
                        selectedTeamIds.includes(teamId);

                      return (
                        <div
                          key={teamId}
                          className={`rounded-xl border p-3 transition ${
                            selected
                              ? "border-[var(--tf-primary)] bg-[var(--tf-primary)]/5"
                              : "border-[var(--tf-border)]"
                          }`}
                        >
                          <div className="flex items-start gap-3">

                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() =>
                                toggleTeamSelection(teamId)
                              }
                              className="mt-1 h-4 w-4 cursor-pointer accent-[var(--tf-primary)]"
                              aria-label={`Select ${team.name}`}
                            />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-[var(--tf-text)]">
                                  {team.name}
                                </p>

                                {selected && (
                                  <Badge variant="success">
                                    Selected
                                  </Badge>
                                )}
                              </div>

                              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                                Team Leader:{" "}
                                {team.team_leader?.name ||
                                  team.team_leader_name ||
                                  "Not assigned"}
                              </p>

                              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                                {team.member_count ??
                                  team.members?.length ??
                                  team.member_ids?.length ??
                                  0}{" "}
                                members
                              </p>

                              <button
                                type="button"
                                onClick={() =>
                                  handlePreviewTeam(teamId)
                                }
                                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--tf-primary)]"
                              >
                                <Eye size={14} />
                                Preview Team
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* TEAM PREVIEW */}

                {loadingPreview && (
                  <div className="rounded-xl border border-[var(--tf-border)] p-4 text-center text-sm text-[var(--tf-muted)]">
                    Loading team details...
                  </div>
                )}

                {previewTeam && !loadingPreview && (
                  <div className="rounded-xl border border-[var(--tf-border)] p-4">

                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[var(--tf-text)]">
                        {previewTeam.name}
                      </h4>

                      <Badge variant="info">
                        {previewTeam.member_count ??
                          previewTeam.members?.length ??
                          0} Members
                      </Badge>
                    </div>

                    {/* TEAM LEADER */}

                    <div className="mt-4 rounded-lg bg-[var(--tf-bg)] p-3">
                      <div className="flex items-center gap-2">
                        <UserRound
                          size={17}
                          className="text-[var(--tf-primary)]"
                        />

                        <p className="text-xs font-bold text-[var(--tf-text)]">
                          Team Leader
                        </p>
                      </div>

                      {previewTeam.team_leader ? (
                        <div className="mt-2">
                          <p className="text-sm font-semibold text-[var(--tf-text)]">
                            {previewTeam.team_leader.name}
                          </p>

                          <p className="mt-1 text-xs text-[var(--tf-muted)]">
                            {previewTeam.team_leader.designation ||
                              "Designation not assigned"}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-[var(--tf-muted)]">
                          No Team Leader assigned
                        </p>
                      )}
                    </div>

                    {/* MEMBERS */}

                    <div className="mt-4">
                      <p className="text-xs font-bold text-[var(--tf-text)]">
                        Team Members
                      </p>

                      {previewTeam.members?.length > 0 ? (
                        <div className="mt-3 space-y-3">
                          {previewTeam.members.map((member) => (
                            <div
                              key={member.id}
                              className="rounded-lg border border-[var(--tf-border)] p-3"
                            >
                              <div className="flex items-start gap-2">
                                <UserRound
                                  size={16}
                                  className="mt-0.5 text-[var(--tf-muted)]"
                                />

                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-[var(--tf-text)]">
                                    {member.name}
                                  </p>

                                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                                    {member.designation ||
                                      "Designation not assigned"}
                                  </p>
                                </div>
                              </div>

                              <div className="mt-3">
                                <div className="mb-2 flex items-center gap-1.5">
                                  <Code2
                                    size={14}
                                    className="text-[var(--tf-muted)]"
                                  />

                                  <span className="text-xs font-semibold text-[var(--tf-muted)]">
                                    Skills
                                  </span>
                                </div>

                                {member.skills?.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {member.skills.map((skill, index) => (
                                      <span
                                        key={`${member.id}-${skill}-${index}`}
                                        className="rounded-md bg-[var(--tf-primary)]/10 px-2 py-1 text-[11px] font-medium text-[var(--tf-primary)]"
                                      >
                                        {skill}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-xs text-[var(--tf-muted)]">
                                    No skills added
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-3 text-xs text-[var(--tf-muted)]">
                          No members assigned to this team.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* ASSIGNMENT SUMMARY */}

                <div className="rounded-xl bg-[var(--tf-bg)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[var(--tf-muted)]">
                      Selected teams
                    </span>

                    <span className="text-sm font-bold text-[var(--tf-text)]">
                      {selectedCount}
                    </span>
                  </div>
                </div>

                {/* SAVE */}

                <Button
                  className="w-full"
                  loading={savingTeams}
                  disabled={
                    savingTeams ||
                    loadingTeams ||
                    !hasTeamChanges
                  }
                  onClick={handleSaveTeams}
                >
                  <Save size={16} />
                  Save Team Assignment
                </Button>

                <p className="text-center text-[11px] text-[var(--tf-muted)]">
                  Only teams assigned to your account can be selected.
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}