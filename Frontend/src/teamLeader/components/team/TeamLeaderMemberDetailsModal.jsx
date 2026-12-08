
import { useEffect, useMemo, useState } from "react";

import {
  X,
  UserRound,
  BriefcaseBusiness,
  Mail,
  Code2,
  ShieldCheck,
  Phone,
  FolderKanban,
  CheckCircle2,
  ListTodo,
  CalendarDays,
  RefreshCw,
  Clock3,
  AlertCircle,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import EmptyState from "../../../components/ui/EmptyState";

import teamLeaderTeamService from "../../services/teamLeaderTeamService";

// =====================================================
// HELPERS
// =====================================================

const getInitials = (name) => {
  if (!name) return "M";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

const getDesignation = (member = {}) => {
  if (typeof member.designation === "string") {
    return member.designation;
  }

  return (
    member.designation?.name ||
    member.designation_name ||
    "Not specified"
  );
};

const getSkills = (member = {}) => {
  const skills =
    member.skill_details ||
    member.skills ||
    [];

  if (!Array.isArray(skills)) return [];

  return skills
    .map((skill) => {
      if (typeof skill === "string") return skill;

      return skill?.name || skill?.title || "";
    })
    .filter(Boolean);
};

const formatDate = (value) => {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not specified";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getProjectStatusVariant = (status) => {
  const normalized = String(status || "").toLowerCase();

  if (normalized === "completed") return "success";
  if (normalized === "in_progress") return "info";
  if (normalized === "on_hold") return "warning";
  if (normalized === "cancelled") return "neutral";

  return "neutral";
};

const formatStatus = (status) => {
  if (!status) return "Not specified";

  return String(status)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

// =====================================================
// DETAIL ITEM
// =====================================================

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[var(--tf-border)] p-4">
      <div className="rounded-lg bg-[var(--tf-primary)]/10 p-2 text-[var(--tf-primary)]">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-[var(--tf-muted)]">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold text-[var(--tf-text)]">
          {value || "Not available"}
        </p>
      </div>
    </div>
  );
}

// =====================================================
// PROJECT CARD
// =====================================================

function ProjectCard({ project }) {
  const progressValue = Number(project.progress ?? 0);

  const progress = Number.isFinite(progressValue)
    ? Math.min(100, Math.max(0, progressValue))
    : 0;

  const completedTasks = Number(project.completed_tasks ?? 0);
  const totalTasks = Number(project.total_tasks ?? 0);

  return (
    <div className="rounded-xl border border-[var(--tf-border)] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="rounded-lg bg-[var(--tf-primary)]/10 p-2 text-[var(--tf-primary)]">
            <FolderKanban size={18} />
          </div>

          <div className="min-w-0">
            <h4 className="break-words text-sm font-semibold text-[var(--tf-text)]">
              {project.name || "Unnamed Project"}
            </h4>

            <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--tf-muted)]">
              <CalendarDays size={13} />
              <span>
                Due: {formatDate(project.due_date)}
              </span>
            </div>
          </div>
        </div>

        <Badge variant={getProjectStatusVariant(project.status)}>
          {formatStatus(project.status)}
        </Badge>
      </div>

      {/* Progress */}
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs text-[var(--tf-muted)]">
            Project Progress
          </span>

          <span className="text-xs font-semibold text-[var(--tf-text)]">
            {progress}%
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-[var(--tf-surface-secondary)]">
          <div
            className="h-full rounded-full bg-[var(--tf-primary)] transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Task Summary */}
      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--tf-muted)]">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 size={14} className="text-green-500" />
          {completedTasks} Completed
        </span>

        <span className="flex items-center gap-1.5">
          <ListTodo size={14} />
          {totalTasks} Total Tasks
        </span>
      </div>
    </div>
  );
}

// =====================================================
// PROJECT SECTION
// =====================================================

function ProjectSection({
  title,
  projects = [],
  icon: Icon,
  emptyTitle,
  emptyDescription,
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon
            size={18}
            className="text-[var(--tf-primary)]"
          />

          <h3 className="text-sm font-bold text-[var(--tf-text)]">
            {title}
          </h3>
        </div>

        <Badge variant="neutral">
          {projects.length}
        </Badge>
      </div>

      {projects.length > 0 ? (
        <div className="space-y-3">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id || project._id || index}
              project={project}
            />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Icon}
            title={emptyTitle}
            description={emptyDescription}
          />
        </Card>
      )}
    </section>
  );
}

// =====================================================
// MAIN MODAL
// =====================================================

export default function TeamLeaderMemberDetailsModal({
  member,
  onClose,
}) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  const memberId = member?.id || member?._id;

  // ---------------------------------------------------
  // FETCH COMPLETE MEMBER DETAILS
  // ---------------------------------------------------

  useEffect(() => {
    let isCurrentRequest = true;

    const fetchDetails = async () => {
      if (!memberId) {
        setDetails(null);
        setLoading(false);
        setError("");
        return;
      }

      setLoading(true);
      setError("");
      setDetails(null);

      try {
        const response =
          await teamLeaderTeamService.getMemberDetails(memberId);

        if (!isCurrentRequest) return;

        setDetails(response);
      } catch (err) {
        if (!isCurrentRequest) return;

        setError(
          err.response?.data?.detail ||
          err.response?.data?.message ||
          "Unable to load member details. Please try again."
        );
      } finally {
        if (isCurrentRequest) {
          setLoading(false);
        }
      }
    };

    fetchDetails();

    return () => {
      isCurrentRequest = false;
    };
  }, [memberId, retryKey]);

  // ---------------------------------------------------
  // ESCAPE KEY
  // ---------------------------------------------------

  useEffect(() => {
    if (!member) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [member, onClose]);

  // ---------------------------------------------------
  // MERGE MEMBER SUMMARY + COMPLETE DETAILS
  // ---------------------------------------------------

  const profile = useMemo(() => {
    return {
      ...member,
      ...(details || {}),
    };
  }, [member, details]);

  const skills = getSkills(profile);

  const currentProjects = Array.isArray(profile.current_projects)
    ? profile.current_projects
    : [];

  const completedProjects = Array.isArray(profile.completed_projects)
    ? profile.completed_projects
    : [];

  const overview = profile.overview || {};

  if (!member) return null;

  // ---------------------------------------------------
  // RENDER
  // ---------------------------------------------------

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-details-title"
        className="tf-anim-up max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--tf-border)] bg-[var(--tf-surface)] px-5 py-4">
          <div>
            <h2
              id="member-details-title"
              className="text-base font-bold text-[var(--tf-text)]"
            >
              Member Details
            </h2>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              View member profile, projects and work progress
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close member details"
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-6 p-5">

          {/* =========================================
              PROFILE
          ========================================= */}

          <Card>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.name || "Member"}
                  className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--tf-primary)]/10 text-xl font-bold text-[var(--tf-primary)]">
                  {getInitials(profile.name)}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-[var(--tf-text)]">
                  {profile.name || "Unknown Member"}
                </h3>

                <p className="mt-1 text-sm text-[var(--tf-muted)]">
                  {getDesignation(profile)}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {profile.role && (
                    <Badge variant="info">
                      {formatStatus(profile.role)}
                    </Badge>
                  )}

                  {typeof profile.is_active === "boolean" && (
                    <Badge
                      variant={
                        profile.is_active ? "success" : "neutral"
                      }
                    >
                      {profile.is_active ? "Active" : "Inactive"}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* =========================================
              LOADING
          ========================================= */}

          {loading && (
            <div className="flex items-center justify-center gap-3 rounded-xl border border-[var(--tf-border)] p-8">
              <RefreshCw
                size={19}
                className="animate-spin text-[var(--tf-primary)]"
              />

              <p className="text-sm text-[var(--tf-muted)]">
                Loading complete member information...
              </p>
            </div>
          )}

          {/* =========================================
              ERROR
          ========================================= */}

          {!loading && error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-5">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={20}
                  className="mt-0.5 shrink-0 text-red-500"
                />

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-[var(--tf-text)]">
                    Unable to load member information
                  </h3>

                  <p className="mt-1 text-sm text-[var(--tf-muted)]">
                    {error}
                  </p>

                  <div className="mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRetryKey((value) => value + 1)}
                    >
                      <RefreshCw size={14} />
                      Retry
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================
              COMPLETE MEMBER INFORMATION
          ========================================= */}

          {!loading && !error && details && (
            <>
              {/* Personal Information */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold text-[var(--tf-text)]">
                  Personal Information
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DetailItem
                    icon={UserRound}
                    label="Member Name"
                    value={profile.name}
                  />

                  <DetailItem
                    icon={BriefcaseBusiness}
                    label="Designation"
                    value={getDesignation(profile)}
                  />

                  <DetailItem
                    icon={Mail}
                    label="Email Address"
                    value={profile.email}
                  />

                  <DetailItem
                    icon={Phone}
                    label="Phone Number"
                    value={profile.phone}
                  />

                  <DetailItem
                    icon={ShieldCheck}
                    label="Account Status"
                    value={
                      typeof profile.is_active === "boolean"
                        ? profile.is_active
                          ? "Active"
                          : "Inactive"
                        : "Not provided"
                    }
                  />
                </div>
              </section>

              {/* Overview */}
              <section className="space-y-3">
                <h3 className="text-sm font-bold text-[var(--tf-text)]">
                  Work Overview
                </h3>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    {
                      label: "Total Projects",
                      value: overview.total_projects,
                      icon: FolderKanban,
                    },
                    {
                      label: "Ongoing Projects",
                      value: overview.ongoing_projects,
                      icon: Clock3,
                    },
                    {
                      label: "Completed Projects",
                      value: overview.completed_projects,
                      icon: CheckCircle2,
                    },
                    {
                      label: "Total Tasks",
                      value: overview.total_tasks,
                      icon: ListTodo,
                    },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.label}
                        className="rounded-xl border border-[var(--tf-border)] p-3"
                      >
                        <Icon
                          size={17}
                          className="text-[var(--tf-primary)]"
                        />

                        <p className="mt-3 text-xl font-bold text-[var(--tf-text)]">
                          {item.value ?? "—"}
                        </p>

                        <p className="mt-1 text-xs text-[var(--tf-muted)]">
                          {item.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-[var(--tf-border)] p-3">
                    <p className="text-xl font-bold text-green-500">
                      {overview.completed_tasks ?? "—"}
                    </p>
                    <p className="text-xs text-[var(--tf-muted)]">
                      Completed Tasks
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--tf-border)] p-3">
                    <p className="text-xl font-bold text-[var(--tf-text)]">
                      {overview.pending_tasks ?? "—"}
                    </p>
                    <p className="text-xs text-[var(--tf-muted)]">
                      Pending Tasks
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--tf-border)] p-3">
                    <p className="text-xl font-bold text-red-500">
                      {overview.overdue_tasks ?? "—"}
                    </p>
                    <p className="text-xs text-[var(--tf-muted)]">
                      Overdue Tasks
                    </p>
                  </div>
                </div>
              </section>

              {/* Skills */}
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Code2
                    size={17}
                    className="text-[var(--tf-primary)]"
                  />

                  <h3 className="text-sm font-bold text-[var(--tf-text)]">
                    Skills
                  </h3>
                </div>

                <Card>
                  {skills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {skills.map((skill, index) => (
                        <Badge
                          key={`${skill}-${index}`}
                          variant="info"
                        >
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon={Code2}
                      title="No skills available"
                      description="No skills have been returned for this member."
                    />
                  )}
                </Card>
              </section>

              {/* Current Projects */}
              <ProjectSection
                title="Current Projects"
                projects={currentProjects}
                icon={FolderKanban}
                emptyTitle="No current projects"
                emptyDescription="This member has no ongoing projects in the assigned teams."
              />

              {/* Completed Projects */}
              <ProjectSection
                title="Completed Projects"
                projects={completedProjects}
                icon={CheckCircle2}
                emptyTitle="No completed projects"
                emptyDescription="This member has no completed projects in the assigned teams."
              />
            </>
          )}

          {/* Details unavailable */}
          {!loading && !error && !details && memberId && (
            <div className="rounded-xl border border-[var(--tf-border)] p-5">
              <p className="text-sm text-[var(--tf-muted)]">
                Member details are not available.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[var(--tf-border)] px-5 py-4">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
