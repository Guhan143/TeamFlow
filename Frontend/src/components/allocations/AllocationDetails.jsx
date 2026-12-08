
import { useEffect } from "react";
import {
  X,
  Boxes,
  Users,
  FolderKanban,
  CalendarDays,
  FileText,
  Mail,
  CheckCircle2,
} from "lucide-react";

// -----------------------------------------
// Helpers
// -----------------------------------------

const getId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value.id || value._id || "");
  }

  return String(value);
};

const getStatus = (value) =>
  String(value || "").trim().toLowerCase();

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const findById = (items = [], id) => {
  const targetId = getId(id);

  if (!targetId || !Array.isArray(items)) return null;

  return (
    items.find((item) => getId(item) === targetId) || null
  );
};

const getMemberName = (member) =>
  member?.full_name ||
  member?.name ||
  member?.username ||
  member?.email ||
  "Unknown Member";

const getInitials = (name) => {
  if (!name || name === "Unknown Member") return "M";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

const getSkillName = (skill, skills = []) => {
  if (typeof skill === "object" && skill !== null) {
    return (
      skill.name ||
      skill.skill_name ||
      "Unknown Skill"
    );
  }

  const foundSkill = findById(skills, skill);

  return (
    foundSkill?.name ||
    foundSkill?.skill_name ||
    null
  );
};

// -----------------------------------------
// Status Configuration
// -----------------------------------------

const getStatusConfig = (status) => {
  const styles = {
    active: {
      label: "Active",
      backgroundColor:
        "color-mix(in srgb, var(--tf-success) 10%, transparent)",
      color: "var(--tf-success)",
      icon: CheckCircle2,
    },

    released: {
      label: "Released",
      backgroundColor: "var(--tf-surface-secondary)",
      color: "var(--tf-muted)",
      icon: Boxes,
    },
  };

  return (
    styles[status] || {
      label: status
        ? status.replace(/_/g, " ")
        : "Unknown",
      backgroundColor:
        "color-mix(in srgb, var(--tf-warning) 10%, transparent)",
      color: "var(--tf-warning)",
      icon: Boxes,
    }
  );
};

// -----------------------------------------
// Component
// -----------------------------------------

export default function AllocationDetails({
  allocation,
  users = [],
  projects = [],
  teams = [],
  resourceRequests = [],
  skills = [],
  open,
  onClose,
}) {
  // -----------------------------------------
  // Escape Key Support
  // -----------------------------------------

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || !allocation) return null;

  // -----------------------------------------
  // Normalize Data
  // -----------------------------------------

  const members = Array.isArray(allocation.member_ids)
    ? allocation.member_ids
    : [];

  const status = getStatus(allocation.status);
  const statusConfig = getStatusConfig(status);
  const StatusIcon = statusConfig.icon;

  // -----------------------------------------
  // Related Records
  // -----------------------------------------

  const project = findById(
    projects,
    allocation.project_id
  );

  const team = findById(
    teams,
    allocation.team_id
  );

  const resourceRequest = findById(
    resourceRequests,
    allocation.resource_request_id
  );

  const projectName =
    project?.name ||
    project?.project_name ||
    project?.title ||
    "Project information unavailable";

  const teamName =
    team?.name ||
    team?.team_name ||
    "Team information unavailable";

  // -----------------------------------------
  // Resource Request
  // -----------------------------------------

  const requestedMembers = resourceRequest?.requested_members;

  const requestedSkillIds = Array.isArray(
    resourceRequest?.skill_ids
  )
    ? resourceRequest.skill_ids
    : [];

  const requestedSkillNames = requestedSkillIds
    .map((skill) => getSkillName(skill, skills))
    .filter(Boolean);

  const resourceRequestDescription = resourceRequest
    ? [
        requestedMembers != null
          ? `${requestedMembers} members requested`
          : null,
        `${requestedSkillIds.length} skills required`,
      ]
        .filter(Boolean)
        .join(" • ")
    : "Resource request information unavailable";

  const resourceRequestReason =
    resourceRequest?.reason ||
    resourceRequest?.description ||
    null;

  // -----------------------------------------
  // Allocated Members
  // -----------------------------------------

  const allocatedMembers = members.map((member) => {
    if (typeof member === "object" && member !== null) {
      return member;
    }

    return (
      findById(users, member) || {
        id: getId(member),
        full_name: "Member information unavailable",
        email: null,
      }
    );
  });

  // -----------------------------------------
  // Allocation Information
  // -----------------------------------------

  const details = [
    {
      label: "Allocation Reference",
      value:
        allocation.allocation_number ||
        "Reference pending",
      icon: Boxes,
    },
    {
      label: "Project",
      value: projectName,
      icon: FolderKanban,
    },
    {
      label: "Team",
      value: teamName,
      icon: Users,
    },
    {
      label: "Resource Request",
      value: resourceRequestDescription,
      icon: FileText,
    },
    {
      label: "Created Date",
      value: formatDate(allocation.created_at),
      icon: CalendarDays,
    },
    {
      label: "Last Updated",
      value: formatDate(allocation.updated_at),
      icon: CalendarDays,
    },
  ];

  // -----------------------------------------
  // Theme Styles
  // -----------------------------------------

  const surfaceStyle = {
    backgroundColor: "var(--tf-surface)",
    color: "var(--tf-text)",
  };

  const secondaryStyle = {
    backgroundColor: "var(--tf-surface-secondary)",
  };

  const mutedStyle = {
    color: "var(--tf-muted)",
  };

  const borderStyle = {
    borderColor: "var(--tf-border)",
  };

  const primarySoftStyle = {
    backgroundColor:
      "color-mix(in srgb, var(--tf-primary) 10%, transparent)",
    color: "var(--tf-primary)",
  };

  // -----------------------------------------
  // UI
  // -----------------------------------------

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">

      {/* Overlay */}

      <button
        type="button"
        aria-label="Close allocation details"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      {/* Drawer */}

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="allocation-details-title"
        className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto shadow-2xl"
        style={surfaceStyle}
      >

        {/* Header */}

        <div
          className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b px-4 py-5 sm:px-6"
          style={{
            ...surfaceStyle,
            ...borderStyle,
          }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                style={primarySoftStyle}
              >
                <Boxes size={19} />
              </div>

              <h2
                id="allocation-details-title"
                className="text-lg font-bold"
              >
                Allocation Details
              </h2>
            </div>

            <p className="mt-2 text-sm" style={mutedStyle}>
              Complete resource assignment information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close allocation details"
            className="shrink-0 rounded-lg p-2 transition hover:opacity-70"
            style={mutedStyle}
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-4 sm:p-6">

          {/* Status */}

          <div
            className="rounded-xl border p-5"
            style={borderStyle}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs" style={mutedStyle}>
                  Allocation Status
                </p>

                <span
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize"
                  style={{
                    backgroundColor:
                      statusConfig.backgroundColor,
                    color: statusConfig.color,
                  }}
                >
                  <StatusIcon size={13} />
                  {statusConfig.label}
                </span>
              </div>

              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                style={primarySoftStyle}
              >
                <Boxes size={25} />
              </div>
            </div>
          </div>

          {/* Allocation Information */}

          <section>
            <h3 className="mb-4 text-sm font-semibold">
              Allocation Information
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              {details.map((detail) => {
                const Icon = detail.icon;

                return (
                  <div
                    key={detail.label}
                    className="rounded-xl border p-4"
                    style={{
                      ...secondaryStyle,
                      ...borderStyle,
                    }}
                  >
                    <div
                      className="mb-2 flex items-center gap-2"
                      style={mutedStyle}
                    >
                      <Icon size={16} />

                      <span className="text-xs">
                        {detail.label}
                      </span>
                    </div>

                    <p className="break-words text-sm font-medium">
                      {detail.value}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Required Skills */}

          {requestedSkillNames.length > 0 && (
            <section>
              <h3 className="mb-3 text-sm font-semibold">
                Required Skills
              </h3>

              <div className="flex flex-wrap gap-2">
                {requestedSkillNames.map((skill, index) => (
                  <span
                    key={`${skill}-${index}`}
                    className="rounded-full px-3 py-1.5 text-xs font-medium"
                    style={primarySoftStyle}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Resource Request Reason */}

          {resourceRequestReason && (
            <section>
              <h3 className="mb-2 text-sm font-semibold">
                Resource Request Reason
              </h3>

              <p
                className="rounded-xl p-4 text-sm leading-6"
                style={{
                  ...secondaryStyle,
                  ...mutedStyle,
                }}
              >
                {resourceRequestReason}
              </p>
            </section>
          )}

          {/* Allocated Members */}

          <section>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                Allocated Members ({allocatedMembers.length})
              </h3>

              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={primarySoftStyle}
              >
                {allocatedMembers.length} Members
              </span>
            </div>

            <div className="space-y-3">
              {allocatedMembers.length > 0 ? (
                allocatedMembers.map((member, index) => {
                  const memberName = getMemberName(member);

                  const memberId = getId(member);

                  return (
                    <div
                      key={memberId || `member-${index}`}
                      className="flex items-center gap-3 rounded-xl border p-4 transition hover:opacity-90"
                      style={borderStyle}
                    >
                      {/* Avatar */}

                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                        style={primarySoftStyle}
                      >
                        {getInitials(memberName)}
                      </div>

                      {/* Member Details */}

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {memberName}
                        </p>

                        {member.email && (
                          <div
                            className="mt-1 flex items-center gap-1.5 text-xs"
                            style={mutedStyle}
                          >
                            <Mail size={13} />

                            <span className="truncate">
                              {member.email}
                            </span>
                          </div>
                        )}
                      </div>

                      <span
                        className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium"
                        style={secondaryStyle}
                      >
                        Member
                      </span>
                    </div>
                  );
                })
              ) : (
                <p
                  className="rounded-xl p-4 text-sm"
                  style={{
                    ...secondaryStyle,
                    ...mutedStyle,
                  }}
                >
                  No allocated members available.
                </p>
              )}
            </div>
          </section>

          {/* Allocation Notes */}

          {allocation.notes && (
            <section>
              <h3 className="mb-2 text-sm font-semibold">
                Allocation Notes
              </h3>

              <p
                className="rounded-xl p-4 text-sm leading-6"
                style={{
                  ...secondaryStyle,
                  ...mutedStyle,
                }}
              >
                {allocation.notes}
              </p>
            </section>
          )}

        </div>
      </div>
    </div>
  );
}
