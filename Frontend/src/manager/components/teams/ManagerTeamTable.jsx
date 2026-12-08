
import { Eye, Power, UsersRound, UserRound } from "lucide-react";

import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import DataTable from "../../../components/ui/DataTable/DataTable";

export default function ManagerTeamTable({
  teams = [],
  loading,
  error,
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  onPageChange,
  onRetry,
  onView,
  onToggleStatus,
  updatingTeamId,
}) {
  const columns = [
    // =====================================================
    // TEAM
    // =====================================================
    {
      key: "name",
      header: "Team",
      render: (_, team) => (
        <div className="flex min-w-44 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
            <UsersRound size={19} />
          </div>

          <div className="min-w-0">
            <p className="truncate font-semibold text-[var(--tf-text)]">
              {team.name}
            </p>

            <p className="mt-1 max-w-52 truncate text-xs text-[var(--tf-muted)]">
              {team.description || "No description"}
            </p>
          </div>
        </div>
      ),
    },

    // =====================================================
    // DEPARTMENT
    // =====================================================
    {
      key: "department_name",
      header: "Department",
      render: (_, team) => (
        <span className="text-sm text-[var(--tf-text)]">
          {team.department_name || "Not available"}
        </span>
      ),
    },

    // =====================================================
    // TEAM LEADER
    // =====================================================
    {
      key: "team_leader_name",
      header: "Team Leader",
      render: (_, team) => (
        <div className="flex min-w-36 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
            <UserRound size={15} />
          </div>

          <span className="truncate text-sm font-medium text-[var(--tf-text)]">
            {team.team_leader_name || "Not assigned"}
          </span>
        </div>
      ),
    },

    // =====================================================
    // MEMBERS
    // =====================================================
    {
      key: "members",
      header: "Members",
      render: (_, team) => {
        const memberCount =
          team.members?.length ?? team.member_ids?.length ?? 0;

        return (
          <div className="flex items-center gap-2">
            <UsersRound
              size={15}
              className="text-[var(--tf-muted)]"
            />

            <span className="font-semibold text-[var(--tf-text)]">
              {memberCount}
            </span>

            <span className="text-xs text-[var(--tf-muted)]">
              {memberCount === 1 ? "Member" : "Members"}
            </span>
          </div>
        );
      },
    },

    // =====================================================
    // STATUS
    // =====================================================
    {
      key: "is_active",
      header: "Status",
      render: (_, team) => (
        <Badge variant={team.is_active ? "success" : "neutral"}>
          {team.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },

    // =====================================================
    // ACTIONS
    // =====================================================
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (_, team) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onView(team)}
          >
            <Eye size={15} />
            View
          </Button>

          <Button
            variant="ghost"
            size="sm"
            loading={updatingTeamId === team.id}
            disabled={Boolean(updatingTeamId)}
            onClick={() => onToggleStatus(team)}
          >
            <Power size={15} />

            {team.is_active ? "Deactivate" : "Activate"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={teams}
      loading={loading}
      error={error}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      totalItems={totalItems}
      onPageChange={onPageChange}
      onRetry={onRetry}
      emptyTitle="No teams found"
      emptyDescription="Teams assigned to your department will appear here."
      skeletonRows={5}
      minWidth="950px"
    />
  );
}
