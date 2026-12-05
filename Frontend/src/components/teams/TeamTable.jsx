
import {
  Eye,
  Pencil,
  UserPlus,
  UsersRound,
  Power,
} from "lucide-react";

import DataTable from "../ui/DataTable/DataTable";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

export default function TeamTable({
  teams = [],
  loading = false,
  error = "",
  currentPage = 1,
  totalPages = 1,
  pageSize = 10,
  totalItems = 0,
  onPageChange,
  onRetry,
  onView,
  onEdit,
  onManageMembers,
  onChangeStatus,
}) {
  const getPersonName = (name, person) =>
    name ||
    person?.full_name ||
    person?.name ||
    person?.username ||
    person?.email ||
    "—";

  const columns = [
    {
      key: "team",
      header: "Team",
      render: (_, team) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
            <UsersRound size={19} />
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
              {team.name}
            </p>

            <p className="mt-0.5 max-w-[220px] truncate text-xs text-[var(--tf-muted)]">
              {team.description || "No description"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "manager",
      header: "Team Manager",
      render: (_, team) => (
        <span className="text-sm text-[var(--tf-text)]">
          {getPersonName(team.manager_name, team.manager)}
        </span>
      ),
    },
    {
      key: "leader",
      header: "Team Leader",
      render: (_, team) => (
        <span className="text-sm text-[var(--tf-text)]">
          {getPersonName(
            team.team_leader_name,
            team.team_leader
          )}
        </span>
      ),
    },
    {
      key: "members",
      header: "Members",
      className: "text-center",
      headerClassName: "text-center",
      render: (_, team) => {
        const memberCount =
          team.member_ids?.length ||
          team.members?.length ||
          0;

        return (
          <span className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-[var(--tf-text)]">
            <UsersRound
              size={15}
              className="text-[var(--tf-muted)]"
            />
            {memberCount}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (_, team) => (
        <Badge variant={team.is_active ? "success" : "warning"}>
          {team.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (_, team) => (
        <div className="flex items-center gap-1 whitespace-nowrap">
          {onView && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onView(team)}
              title="View team"
              aria-label={`View ${team.name}`}
            >
              <Eye size={16} />
            </Button>
          )}

          {onEdit && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(team)}
              title="Edit team"
              aria-label={`Edit ${team.name}`}
            >
              <Pencil size={16} />
            </Button>
          )}

          {onManageMembers && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onManageMembers(team)}
              title="Manage members"
              aria-label={`Manage members of ${team.name}`}
            >
              <UserPlus size={16} />
            </Button>
          )}

          {onChangeStatus && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChangeStatus(team)}
              title={team.is_active ? "Deactivate team" : "Activate team"}
              aria-label={`${team.is_active ? "Deactivate" : "Activate"} ${team.name}`}
            >
              <Power
                size={16}
                className={
                  team.is_active
                    ? "text-[var(--tf-danger)]"
                    : "text-[var(--tf-success)]"
                }
              />
            </Button>
          )}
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
      getRowId={(team) => team.id || team._id}
      emptyTitle="No teams found"
      emptyDescription="Create a team to start organizing your members and assigning responsibilities."
      skeletonRows={5}
      minWidth="900px"
    />
  );
}
