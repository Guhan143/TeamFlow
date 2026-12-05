
import {
  X,
  Boxes,
  Users,
  FolderKanban,
  CalendarDays,
  FileText,
  Mail,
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

  if (!targetId) return null;

  return items.find((item) => getId(item) === targetId) || null;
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

// -----------------------------------------
// Component
// -----------------------------------------

export default function AllocationDetails({
  allocation,
  users = [],
  projects = [],
  teams = [],
  resourceRequests = [],
  open,
  onClose,
}) {
  if (!open || !allocation) return null;

  const members = allocation.member_ids || [];
  const status = allocation.status?.toLowerCase();

  // -----------------------------------------
  // Related Records
  // -----------------------------------------

  const project = findById(projects, allocation.project_id);
  const team = findById(teams, allocation.team_id);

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
  const requestedSkills = resourceRequest?.skill_ids?.length || 0;

  const resourceRequestDescription = resourceRequest
    ? [
        requestedMembers
          ? `${requestedMembers} members requested`
          : null,
        `${requestedSkills} skills required`,
      ]
        .filter(Boolean)
        .join(" • ")
    : "Resource request information unavailable";

  const resourceRequestReason = resourceRequest?.reason || null;

  // -----------------------------------------
  // Allocated Members
  // -----------------------------------------

  const allocatedMembers = members.map((member) => {
    if (typeof member === "object" && member !== null) {
      return member;
    }

    return (
      findById(users, member) || {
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
      value: allocation.allocation_number || "Reference pending",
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

  const statusStyle =
    status === "active"
      ? {
          backgroundColor:
            "color-mix(in srgb, var(--tf-success) 10%, transparent)",
          color: "var(--tf-success)",
        }
      : {
          backgroundColor:
            "color-mix(in srgb, var(--tf-danger) 9%, transparent)",
          color: "var(--tf-danger)",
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
        className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto shadow-2xl"
        style={surfaceStyle}
      >
        {/* Header */}

        <div
          className="sticky top-0 z-20 flex items-center justify-between border-b px-6 py-5"
          style={{
            ...surfaceStyle,
            ...borderStyle,
          }}
        >
          <div>
            <div className="flex items-center gap-2">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-lg"
                style={primarySoftStyle}
              >
                <Boxes size={19} />
              </div>

              <h2 className="text-lg font-bold">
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
            className="rounded-lg p-2 transition hover:opacity-70"
            style={mutedStyle}
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-6">

          {/* Status */}

          <div
            className="rounded-xl border p-5"
            style={borderStyle}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs" style={mutedStyle}>
                  Allocation Status
                </p>

                <span
                  className="mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize"
                  style={statusStyle}
                >
                  {allocation.status || "Unknown"}
                </span>
              </div>

              <div
                className="flex h-12 w-12 items-center justify-center rounded-xl"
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

                    <p className=" break-words text-sm font-normal">
                      {detail.value}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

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

                  return (
                    <div
                      key={getId(member) || index}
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
                  No member information available.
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
