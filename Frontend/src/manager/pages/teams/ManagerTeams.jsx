
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, UsersRound } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";

import ManagerTeamStats from "../../components/teams/ManagerTeamStats";
import ManagerTeamFilters from "../../components/teams/ManagerTeamFilters";
import ManagerTeamTable from "../../components/teams/ManagerTeamTable";
import ManagerTeamDetails from "../../components/teams/ManagerTeamDetails";

import managerTeamService from "../../services/managerTeamService";

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
  search: "",
  status: "",
};

const getErrorMessage = (error) =>
  error?.response?.data?.detail ||
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

export default function ManagerTeams() {
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState(null);

  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    members: 0,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [saving, setSaving] = useState(false);
  const [updatingTeamId, setUpdatingTeamId] = useState(null);

  // =====================================================
  // FETCH TEAMS
  // =====================================================

  const fetchTeams = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const isActive =
          filters.status === "active"
            ? true
            : filters.status === "inactive"
              ? false
              : undefined;

        const [listResponse, activeResponse, inactiveResponse] =
          await Promise.all([
            managerTeamService.getTeams({
              is_active: isActive,
              skip: (currentPage - 1) * PAGE_SIZE,
              limit: PAGE_SIZE,
            }),

            managerTeamService.getTeams({
              is_active: true,
              skip: 0,
              limit: 1,
            }),

            managerTeamService.getTeams({
              is_active: false,
              skip: 0,
              limit: 1,
            }),
          ]);

        const list = listResponse?.items || [];

        const activeCount = activeResponse?.total || 0;
        const inactiveCount = inactiveResponse?.total || 0;

        const currentPageMembers = list.reduce(
          (total, team) =>
            total +
            (team.members?.length ??
              team.member_ids?.length ??
              0),
          0
        );

        setTeams(list);
        setTotalItems(listResponse?.total || 0);

        setStats({
          total: activeCount + inactiveCount,
          active: activeCount,
          inactive: inactiveCount,
          members: currentPageMembers,
        });

        // Update selected team if it appears in the refreshed list.
        setSelectedTeam((previous) => {
          if (!previous) return null;

          const refreshedTeam = list.find(
            (team) => team.id === previous.id
          );

          return refreshedTeam
            ? { ...previous, ...refreshedTeam }
            : previous;
        });
      } catch (err) {
        console.error("Manager teams error:", err);
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters.status, currentPage]
  );

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  // =====================================================
  // FILTERS
  // =====================================================

  const handleFilterChange = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setCurrentPage(1);
  };

  // =====================================================
  // VIEW TEAM DETAILS
  // =====================================================

  const handleViewTeam = async (team) => {
    try {
      const response = await managerTeamService.getTeamById(
        team.id
      );

      setSelectedTeam(response);
    } catch (err) {
      console.error("Team details error:", err);
      window.alert(getErrorMessage(err));
    }
  };

  // =====================================================
  // UPDATE TEAM
  // =====================================================

  const handleSaveTeam = async (teamId, data) => {
    try {
      setSaving(true);

      const updatedTeam = await managerTeamService.updateTeam(
        teamId,
        data
      );

      setSelectedTeam((previous) =>
        previous?.id === teamId
          ? { ...previous, ...updatedTeam }
          : previous
      );

      setTeams((previous) =>
        previous.map((team) =>
          team.id === teamId
            ? { ...team, ...updatedTeam }
            : team
        )
      );

      return true;
    } catch (err) {
      console.error("Update team error:", err);
      window.alert(getErrorMessage(err));
      return false;
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // ACTIVATE / DEACTIVATE TEAM
  // =====================================================

  const handleToggleStatus = async (team) => {
    const nextStatus = !team.is_active;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } "${team.name}"?`
    );

    if (!confirmed) return;

    try {
      setUpdatingTeamId(team.id);

      const updatedTeam =
        await managerTeamService.updateTeamStatus(
          team.id,
          nextStatus
        );

      setSelectedTeam((previous) =>
        previous?.id === team.id
          ? { ...previous, ...updatedTeam }
          : previous
      );

      await fetchTeams(true);
    } catch (err) {
      console.error("Team status error:", err);
      window.alert(getErrorMessage(err));
    } finally {
      setUpdatingTeamId(null);
    }
  };

  // =====================================================
  // SEARCH
  // =====================================================

  const normalizedSearch = filters.search.trim().toLowerCase();

  const visibleTeams = useMemo(() => {
    if (!normalizedSearch) return teams;

    return teams.filter((team) => {
      const searchableValues = [
        team.name,
        team.description,
        team.department_name,
        team.team_leader_name,
        ...(team.members || []).map((member) => member.name),
      ];

      return searchableValues.some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(normalizedSearch)
      );
    });
  }, [teams, normalizedSearch]);

  // =====================================================
  // PAGINATION
  // =====================================================

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / PAGE_SIZE)
  );

  // =====================================================
  // HEADER ACTIONS
  // =====================================================

  const headerActions = (
    <Button
      variant="secondary"
      onClick={() => fetchTeams(true)}
      loading={refreshing}
      disabled={refreshing || loading}
    >
      <RefreshCw size={16} />
      Refresh
    </Button>
  );

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="space-y-7">
      <PageHeader
        title="My Teams"
        description="Monitor your department teams, Team Leaders and assigned members."
        icon={UsersRound}
        actions={headerActions}
      />

      <ManagerTeamStats
        total={stats.total}
        active={stats.active}
        inactive={stats.inactive}
        members={stats.members}
      />

      <ManagerTeamFilters
        values={filters}
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      <ManagerTeamTable
        teams={visibleTeams}
        loading={loading}
        error={error}
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={PAGE_SIZE}
        totalItems={totalItems}
        onPageChange={setCurrentPage}
        onRetry={() => fetchTeams()}
        onView={handleViewTeam}
        onToggleStatus={handleToggleStatus}
        updatingTeamId={updatingTeamId}
      />

      {selectedTeam && (
        <ManagerTeamDetails
          team={selectedTeam}
          onClose={() => setSelectedTeam(null)}
          onSave={handleSaveTeam}
          saving={saving}
        />
      )}
    </div>
  );
}
