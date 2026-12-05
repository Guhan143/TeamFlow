import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  RefreshCw,
  UsersRound,
  X,
} from "lucide-react";

import Button from "../../components/ui/Button";

import TeamStats from "../../components/teams/TeamStats";
import TeamFilters from "../../components/teams/TeamFilters";
import TeamTable from "../../components/teams/TeamTable";
import TeamFormModal from "../../components/teams/TeamFormModal";
import TeamDetails from "../../components/teams/TeamDetails";
import TeamMembersModal from "../../components/teams/TeamMembersModal";
import TeamStatusModal from "../../components/teams/TeamStatusModal";

import {
  getTeams,
  getTeamById,
  createTeam,
  updateTeam,
  updateTeamStatus,
  addTeamMember,
  removeTeamMember,
} from "../../services/teamService";

import { usersService } from "../../services/usersService";
import { getErrorMessage } from "../../utils/getErrorMessage";

const PAGE_SIZE = 10;
const FETCH_LIMIT = 100;

// =========================================
// RESPONSE HELPERS
// =========================================

const extractUsers = (response) => {
  if (Array.isArray(response)) return response;

  return (
    response?.items ||
    response?.users ||
    response?.results ||
    response?.data?.items ||
    response?.data ||
    []
  );
};

const getUserId = (user) => String(user?.id || user?._id || "");

const getUserName = (user) =>
  user?.full_name ||
  user?.name ||
  user?.username ||
  user?.email ||
  "Unnamed User";

const getTeamId = (team) => team?.id || team?._id;

// =========================================
// TEAM PAGE
// =========================================

export default function TeamPage() {
  // =========================================
  // FILTERS AND PAGINATION
  // =========================================

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  // =========================================
  // DATA
  // =========================================

  const [teams, setTeams] = useState([]);
  const [totalTeams, setTotalTeams] = useState(0);

  const [managers, setManagers] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [members, setMembers] = useState([]);

  // =========================================
  // UI STATES
  // =========================================

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  // =========================================
  // MODAL STATES
  // =========================================

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);

  const [selectedTeam, setSelectedTeam] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const [membersTeam, setMembersTeam] = useState(null);
  const [statusTeam, setStatusTeam] = useState(null);

  // =========================================
  // USER LOOKUP DATA
  // =========================================

  const userLookups = useMemo(
    () => ({
      managers,
      leaders,
      members,
    }),
    [managers, leaders, members],
  );

  // =========================================
  // ENRICH TEAM DATA
  // =========================================

  const enrichTeam = useCallback(
    (team, lookups = userLookups) => {
      if (!team) return team;

      const manager = (lookups.managers || []).find(
        (user) => getUserId(user) === String(team.manager_id),
      );

      const leader = (lookups.leaders || []).find(
        (user) => getUserId(user) === String(team.team_leader_id),
      );

      const assignedMembers = (team.member_ids || [])
        .map((memberId) =>
          (lookups.members || []).find(
            (user) => getUserId(user) === String(memberId),
          ),
        )
        .filter(Boolean);

      return {
        ...team,

        manager: manager || team.manager || null,
        manager_name: manager
          ? getUserName(manager)
          : team.manager_name || team.manager?.name || "—",

        team_leader: leader || team.team_leader || null,
        team_leader_name: leader
          ? getUserName(leader)
          : team.team_leader_name || team.team_leader?.name || "—",

        members:
          assignedMembers.length > 0
            ? assignedMembers
            : team.members || [],
      };
    },
    [userLookups],
  );

  // =========================================
  // FETCH USERS
  // =========================================

  const fetchUsers = useCallback(async () => {
    const fetchByRole = async (role) => {
      try {
        const response = await usersService.getUsers({
          role,
          is_active: true,
          skip: 0,
          limit: FETCH_LIMIT,
        });

        return extractUsers(response);
      } catch (err) {
        console.error(`Failed to fetch ${role} users:`, err);
        return [];
      }
    };

    const [managerUsers, leaderUsers, memberUsers] = await Promise.all([
      fetchByRole("team_manager"),
      fetchByRole("team_leader"),
      fetchByRole("member"),
    ]);

    const lookups = {
      managers: managerUsers,
      leaders: leaderUsers,
      members: memberUsers,
    };

    setManagers(managerUsers);
    setLeaders(leaderUsers);
    setMembers(memberUsers);

    return lookups;
  }, []);

  // =========================================
  // FETCH TEAMS
  // =========================================

  const fetchTeams = useCallback(async ({ showLoading = true } = {}) => {
    try {
      if (showLoading) setLoading(true);

      setError("");

      const response = await getTeams({
        skip: 0,
        limit: FETCH_LIMIT,
      });

      const items = response?.items || [];

      setTeams(items);
      setTotalTeams(response?.total ?? items.length);

      return items;
    } catch (err) {
      console.error("Fetch teams error:", err);

      setError(getErrorMessage(err, "Unable to load teams."));

      throw err;
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  // =========================================
  // INITIAL DATA FETCH
  // =========================================

  useEffect(() => {
    const initialize = async () => {
      try {
        await Promise.all([fetchUsers(), fetchTeams()]);
      } catch (err) {
        console.error("Team page initialization error:", err);
      }
    };

    initialize();
  }, [fetchUsers, fetchTeams]);

  // =========================================
  // ENRICHED TEAMS
  // =========================================

  const enrichedTeams = useMemo(
    () => teams.map((team) => enrichTeam(team)),
    [teams, enrichTeam],
  );

  // =========================================
  // REFRESH
  // =========================================

  const handleRefresh = async () => {
    setRefreshing(true);
    setActionMessage("");

    try {
      const [, refreshedTeams] = await Promise.all([
        fetchUsers(),
        fetchTeams({ showLoading: false }),
      ]);

      // Keep the currently selected team synchronized.
      if (selectedTeam) {
        const latestTeam = refreshedTeams.find(
          (team) => String(getTeamId(team)) === String(getTeamId(selectedTeam)),
        );

        if (latestTeam) {
          setSelectedTeam(latestTeam);
        }
      }

      if (membersTeam) {
        const latestTeam = refreshedTeams.find(
          (team) => String(getTeamId(team)) === String(getTeamId(membersTeam)),
        );

        if (latestTeam) {
          setMembersTeam(latestTeam);
        }
      }
    } catch (err) {
      console.error("Team refresh error:", err);
    } finally {
      setRefreshing(false);
    }
  };

  // =========================================
  // FILTER TEAMS
  // =========================================

  const filteredTeams = useMemo(() => {
    const query = search.trim().toLowerCase();

    return enrichedTeams.filter((team) => {
      const matchesSearch =
        !query ||
        team.name?.toLowerCase().includes(query) ||
        team.description?.toLowerCase().includes(query) ||
        team.manager_name?.toLowerCase().includes(query) ||
        team.team_leader_name?.toLowerCase().includes(query);

      const matchesStatus =
        status === "all" ||
        (status === "active" && team.is_active) ||
        (status === "inactive" && !team.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [enrichedTeams, search, status]);

  // =========================================
  // PAGINATION
  // =========================================

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTeams.length / PAGE_SIZE),
  );

  const paginatedTeams = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;

    return filteredTeams.slice(start, start + PAGE_SIZE);
  }, [filteredTeams, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, status]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // =========================================
  // TEAM STATISTICS
  // =========================================

  const stats = useMemo(
    () => ({
      total: totalTeams,

      active: teams.filter((team) => team.is_active).length,

      inactive: teams.filter((team) => !team.is_active).length,

      members: teams.reduce(
        (total, team) => total + (team.member_ids?.length || 0),
        0,
      ),
    }),
    [teams, totalTeams],
  );

  // =========================================
  // RESET FILTERS
  // =========================================

  const handleReset = () => {
    setSearch("");
    setStatus("all");
    setCurrentPage(1);
  };

  // =========================================
  // CREATE TEAM
  // =========================================

  const handleCreate = () => {
    setEditingTeam(null);
    setError("");
    setActionMessage("");
    setShowFormModal(true);
  };

  // =========================================
  // EDIT TEAM
  // =========================================

  const handleEdit = (team) => {
    setEditingTeam(team);
    setError("");
    setActionMessage("");
    setShowFormModal(true);
  };

  // =========================================
  // CREATE / UPDATE TEAM
  // =========================================

  const handleFormSubmit = async (payload) => {
    try {
      setSaving(true);
      setError("");
      setActionMessage("");

      if (editingTeam) {
        const updatedTeam = await updateTeam(
          getTeamId(editingTeam),
          payload,
        );

        setActionMessage("Team updated successfully.");

        if (
          selectedTeam &&
          String(getTeamId(selectedTeam)) === String(getTeamId(editingTeam))
        ) {
          setSelectedTeam(updatedTeam);
        }
      } else {
        await createTeam(payload);
        setActionMessage("Team created successfully.");
      }

      setShowFormModal(false);
      setEditingTeam(null);

      const [, refreshedTeams] = await Promise.all([
        fetchUsers(),
        fetchTeams({ showLoading: false }),
      ]);

      if (selectedTeam) {
        const latestTeam = refreshedTeams.find(
          (team) => String(getTeamId(team)) === String(getTeamId(selectedTeam)),
        );

        if (latestTeam) setSelectedTeam(latestTeam);
      }
    } catch (err) {
      console.error("Save team error:", err);

      setError(getErrorMessage(err, "Unable to save team."));
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // VIEW TEAM DETAILS
  // =========================================

  const handleView = async (team) => {
    try {
      setError("");
      setActionMessage("");

      const [response, lookups] = await Promise.all([
        getTeamById(getTeamId(team)),
        fetchUsers(),
      ]);

      setSelectedTeam(enrichTeam(response, lookups));
      setShowDetails(true);

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error("Get team details error:", err);

      setError(getErrorMessage(err, "Unable to load team details."));
    }
  };

  // =========================================
  // MANAGE TEAM MEMBERS
  // =========================================

  const handleManageMembers = (team) => {
    setError("");
    setActionMessage("");
    setMembersTeam(enrichTeam(team));
  };

  // =========================================
  // ADD TEAM MEMBER
  // =========================================

  const handleAddMember = async (memberId) => {
    if (!membersTeam) return;

    try {
      setSaving(true);
      setError("");
      setActionMessage("");

      const teamId = getTeamId(membersTeam);

      await addTeamMember(teamId, memberId);

      const [lookups, refreshedTeams] = await Promise.all([
        fetchUsers(),
        fetchTeams({ showLoading: false }),
      ]);

      const updatedTeam = refreshedTeams.find(
        (team) => String(getTeamId(team)) === String(teamId),
      );

      if (updatedTeam) {
        setMembersTeam(enrichTeam(updatedTeam, lookups));

        if (
          selectedTeam &&
          String(getTeamId(selectedTeam)) === String(teamId)
        ) {
          setSelectedTeam(enrichTeam(updatedTeam, lookups));
        }
      }

      setActionMessage("Team member added successfully.");
    } catch (err) {
      console.error("Add team member error:", err);

      setError(getErrorMessage(err, "Unable to add team member."));

      throw err;
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // REMOVE TEAM MEMBER
  // =========================================

  const handleRemoveMember = async (memberId) => {
    if (!membersTeam) return;

    try {
      setSaving(true);
      setError("");
      setActionMessage("");

      const teamId = getTeamId(membersTeam);

      await removeTeamMember(teamId, memberId);

      const [lookups, refreshedTeams] = await Promise.all([
        fetchUsers(),
        fetchTeams({ showLoading: false }),
      ]);

      const updatedTeam = refreshedTeams.find(
        (team) => String(getTeamId(team)) === String(teamId),
      );

      if (updatedTeam) {
        setMembersTeam(enrichTeam(updatedTeam, lookups));

        if (
          selectedTeam &&
          String(getTeamId(selectedTeam)) === String(teamId)
        ) {
          setSelectedTeam(enrichTeam(updatedTeam, lookups));
        }
      }

      setActionMessage("Team member removed successfully.");
    } catch (err) {
      console.error("Remove team member error:", err);

      setError(getErrorMessage(err, "Unable to remove team member."));

      throw err;
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // OPEN STATUS MODAL
  // =========================================

  const handleChangeStatus = (team) => {
    setError("");
    setActionMessage("");
    setStatusTeam(team);
  };

  // =========================================
  // ACTIVATE / DEACTIVATE TEAM
  // =========================================

  const handleStatusConfirm = async (nextStatus) => {
    if (!statusTeam) return;

    try {
      setSaving(true);
      setError("");
      setActionMessage("");

      const teamId = getTeamId(statusTeam);

      await updateTeamStatus(teamId, nextStatus);

      setStatusTeam(null);

      setActionMessage(
        nextStatus
          ? "Team activated successfully."
          : "Team deactivated successfully.",
      );

      const refreshedTeams = await fetchTeams({
        showLoading: false,
      });

      const updatedTeam = refreshedTeams.find(
        (team) => String(getTeamId(team)) === String(teamId),
      );

      if (
        updatedTeam &&
        selectedTeam &&
        String(getTeamId(selectedTeam)) === String(teamId)
      ) {
        setSelectedTeam(updatedTeam);
      }
    } catch (err) {
      console.error("Team status update error:", err);

      setError(getErrorMessage(err, "Unable to update team status."));
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // TEAM DETAILS VIEW
  // =========================================

  if (showDetails && selectedTeam) {
    return (
      <TeamDetails
        team={enrichTeam(selectedTeam)}
        onBack={() => setShowDetails(false)}
        onEdit={() => {
          setShowDetails(false);
          handleEdit(selectedTeam);
        }}
        onManageMembers={() => {
          setShowDetails(false);
          handleManageMembers(selectedTeam);
        }}
      />
    );
  }

  // =========================================
  // MAIN UI
  // =========================================

  return (
    <div className="space-y-6">
      {/* PAGE HEADER (same pattern as Projects) */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10">
            <UsersRound size={26} className="text-[var(--tf-primary)]" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[var(--tf-text)]">
              Team Management
            </h1>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              Organize teams, assign leaders and manage team members.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing || loading || saving}
          >
            <RefreshCw
              size={16}
              className={refreshing || loading ? "animate-spin" : ""}
            />
            Refresh
          </Button>

          <Button
            type="button"
            variant="primary"
            onClick={handleCreate}
            disabled={saving}
          >
            <Plus size={17} />
            Create Team
          </Button>
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[var(--tf-danger)]/20 bg-[var(--tf-danger)]/5 p-4"
        >
          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0 text-[var(--tf-danger)]"
          />

          <p className="min-w-0 flex-1 text-sm font-medium text-[var(--tf-danger)]">
            {error}
          </p>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </Button>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {actionMessage && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-[var(--tf-success)]/20 bg-[var(--tf-success)]/5 p-4"
        >
          <CheckCircle2
            size={19}
            className="mt-0.5 shrink-0 text-[var(--tf-success)]"
          />

          <p className="min-w-0 flex-1 text-sm font-medium text-[var(--tf-success)]">
            {actionMessage}
          </p>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setActionMessage("")}
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </Button>
        </div>
      )}

      {/* TEAM STATISTICS */}

      <TeamStats stats={stats} />

      {/* FILTERS */}

      <TeamFilters
        search={search}
        setSearch={setSearch}
        status={status}
        setStatus={setStatus}
        onReset={handleReset}
      />

      {/* TEAM TABLE */}

      <TeamTable
        teams={paginatedTeams}
        loading={loading}
        error={error}
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={PAGE_SIZE}
        totalItems={filteredTeams.length}
        onPageChange={setCurrentPage}
        onRetry={handleRefresh}
        onView={handleView}
        onEdit={handleEdit}
        onManageMembers={handleManageMembers}
        onChangeStatus={handleChangeStatus}
      />

      {/* CREATE / EDIT TEAM */}

      <TeamFormModal
        open={showFormModal}
        onClose={() => {
          if (!saving) {
            setShowFormModal(false);
            setEditingTeam(null);
          }
        }}
        onSubmit={handleFormSubmit}
        team={editingTeam}
        managers={managers}
        leaders={leaders}
        loading={saving}
      />

      {/* MANAGE MEMBERS */}

      <TeamMembersModal
        open={Boolean(membersTeam)}
        onClose={() => {
          if (!saving) {
            setMembersTeam(null);
          }
        }}
        team={membersTeam}
        availableMembers={members}
        onAddMember={handleAddMember}
        onRemoveMember={handleRemoveMember}
        loading={saving}
      />

      {/* TEAM STATUS */}

      <TeamStatusModal
        open={Boolean(statusTeam)}
        onClose={() => {
          if (!saving) {
            setStatusTeam(null);
          }
        }}
        team={statusTeam}
        onConfirm={handleStatusConfirm}
        loading={saving}
      />
    </div>
  );
}