
import {
  BriefcaseBusiness,
  Mail,
  Eye,
} from "lucide-react";

import DataTable from "../../../components/ui/DataTable/DataTable";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";

const getInitials = (name) => {
  if (!name?.trim()) return "M";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

const getDesignation = (member) => {
  if (typeof member.designation === "string") {
    return member.designation || "Not specified";
  }

  return (
    member.designation?.name ||
    member.designation_name ||
    "Not specified"
  );
};

const getSkills = (member) => {
  const skills = member.skill_details || member.skills || [];

  if (!Array.isArray(skills)) return [];

  return [
    ...new Set(
      skills
        .map((skill) => {
          if (typeof skill === "string") return skill.trim();

          return (
            skill?.name?.trim() ||
            skill?.title?.trim() ||
            ""
          );
        })
        .filter(Boolean)
    ),
  ];
};

export default function TeamLeaderTeamMembersTable({
  members = [],
  loading = false,
  error = "",
  onRetry,
  onViewMember,
}) {
  const columns = [
    {
      key: "member",
      header: "Member",
      render: (_, member) => (
        <button
          type="button"
          onClick={() => onViewMember?.(member)}
          className="group flex min-w-0 items-center gap-3 text-left"
          aria-label={`View ${member.name || "member"} details`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-xs font-bold text-[var(--tf-primary)]">
            {getInitials(member.name)}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--tf-text)] transition-colors group-hover:text-[var(--tf-primary)]">
              {member.name || "Unknown Member"}
            </p>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              View member profile
            </p>
          </div>
        </button>
      ),
    },

    {
      key: "designation",
      header: "Designation",
      render: (_, member) => (
        <div className="flex items-center gap-2">
          <BriefcaseBusiness
            size={15}
            className="shrink-0 text-[var(--tf-muted)]"
          />

          <span className="text-sm text-[var(--tf-text)]">
            {getDesignation(member)}
          </span>
        </div>
      ),
    },

    {
      key: "email",
      header: "Email",
      render: (_, member) => (
        <div className="flex min-w-0 items-center gap-2">
          <Mail
            size={15}
            className="shrink-0 text-[var(--tf-muted)]"
          />

          <span
            className="max-w-[220px] truncate text-sm text-[var(--tf-muted)]"
            title={member.email || ""}
          >
            {member.email || "Not provided"}
          </span>
        </div>
      ),
    },

    {
      key: "skills",
      header: "Skills",
      render: (_, member) => {
        const skills = getSkills(member);

        return (
          <div className="flex max-w-xs flex-wrap gap-1.5">
            {skills.length > 0 ? (
              <>
                {skills.slice(0, 3).map((skill) => (
                  <Badge key={skill} variant="neutral">
                    {skill}
                  </Badge>
                ))}

                {skills.length > 3 && (
                  <Badge variant="info">
                    +{skills.length - 3}
                  </Badge>
                )}
              </>
            ) : (
              <span className="text-xs text-[var(--tf-muted)]">
                No skills added
              </span>
            )}
          </div>
        );
      },
    },

    {
      key: "status",
      header: "Status",
      render: (_, member) => {
        if (typeof member.is_active !== "boolean") {
          return (
            <span className="text-xs text-[var(--tf-muted)]">
              Not available
            </span>
          );
        }

        return (
          <Badge
            variant={member.is_active ? "success" : "neutral"}
          >
            {member.is_active ? "Active" : "Inactive"}
          </Badge>
        );
      },
    },

    {
      key: "action",
      header: "Action",
      render: (_, member) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onViewMember?.(member)}
        >
          <Eye size={14} />
          View
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={members}
      loading={loading}
      error={error}
      onRetry={onRetry}
      getRowId={(member, index) =>
        member.id || member._id || index
      }
      emptyTitle="No team members found"
      emptyDescription="Try changing your search or designation filters."
      skeletonRows={5}
      minWidth="850px"
    />
  );
}
