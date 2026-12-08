
import { Eye, Users } from "lucide-react";

import DataTable from "../../../components/ui/DataTable/DataTable";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";

export default function ManagerMemberTable({
  members = [],
  loading,
  error,
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  onPageChange,
  onRetry,
  onView,
}) {
  const columns = [
    {
      key: "member",
      header: "Member",
      render: (_, member = {}) => (
        <div className="flex min-w-[190px] items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {member.avatar_url ? (
              <img
                src={member.avatar_url}
                alt={member.name || "Member"}
                className="h-full w-full object-cover"
              />
            ) : (
              member.name?.charAt(0)?.toUpperCase() || "M"
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate font-medium text-[var(--tf-text)]">
              {member.name || "Unnamed Member"}
            </p>

            <p className="truncate text-xs text-[var(--tf-muted)]">
              {member.email || "No email"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "designation",
      header: "Designation",
      render: (_, member = {}) => (
        <span className="text-sm text-[var(--tf-text)]">
          {member.designation || "Not assigned"}
        </span>
      ),
    },
    {
      key: "teams",
      header: "Teams",
      render: (_, member = {}) => (
        <div className="flex min-w-[130px] items-center gap-2">
          <Users
            size={15}
            className="shrink-0 text-[var(--tf-muted)]"
          />

          <span className="text-sm text-[var(--tf-text)]">
            {member.teams?.map((team) => team.name).join(", ") ||
              "No team"}
          </span>
        </div>
      ),
    },
    {
      key: "skills",
      header: "Skills",
      render: (_, member = {}) => {
        const skills = member.skill_details || [];

        return (
          <div className="flex max-w-[220px] flex-wrap gap-1">
            {skills.slice(0, 3).map((skill, index) => (
              <span
                key={skill.id || skill.name || index}
                className="rounded-md bg-[var(--tf-surface-secondary)] px-2 py-1 text-xs text-[var(--tf-text)]"
              >
                {skill.name}
              </span>
            ))}

            {skills.length > 3 && (
              <span className="text-xs text-[var(--tf-muted)]">
                +{skills.length - 3} more
              </span>
            )}

            {!skills.length && (
              <span className="text-xs text-[var(--tf-muted)]">
                No skills
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "performance",
      header: "Task Performance",
      render: (_, member = {}) => {
        const overview = member.overview || {};
        const total = overview.total_tasks || 0;
        const completed = overview.completed_tasks || 0;

        const progress = total
          ? Math.round((completed / total) * 100)
          : 0;

        return (
          <div className="min-w-[120px]">
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-[var(--tf-muted)]">
                {completed}/{total} completed
              </span>

              <span className="font-medium text-[var(--tf-text)]">
                {progress}%
              </span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--tf-border)]">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (_, member = {}) => (
        <Badge variant={member.is_active ? "success" : "danger"}>
          {member.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (_, member = {}) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onView?.(member)}
          disabled={!member.id}
        >
          <Eye size={15} className="mr-1" />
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
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      totalItems={totalItems}
      onPageChange={onPageChange}
      onRetry={onRetry}
      getRowId={(member, index) =>
        member?.id || member?._id || index
      }
      emptyTitle="No team members found"
      emptyDescription="There are no members matching your current filters."
      skeletonRows={5}
      minWidth="1050px"
    />
  );
}
