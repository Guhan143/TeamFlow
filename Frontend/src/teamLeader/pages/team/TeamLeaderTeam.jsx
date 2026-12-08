
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  RefreshCw,
  UsersRound,
  Search,
  ChevronRight,
} from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import LoadingState from "../../../components/ui/LoadingState";
import EmptyState from "../../../components/ui/EmptyState";

import TeamLeaderTeamDetails from "../../components/team/TeamLeaderTeamDetails";
import teamLeaderTeamService from "../../services/teamLeaderTeamService";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getErrorMessage = (error) =>
  error?.response?.data?.detail ||
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

const getTeamId = (team) => team?.id || team?._id || "";

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function TeamLeaderTeam() {
  // -----------------------------------------------
  // STATE
  // -----------------------------------------------

  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [selectedTeam, setSelectedTeam] = useState(null);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [error, setError] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [detailsError, setDetailsError] = useState("");

  // -----------------------------------------------
  // REFS
  // -----------------------------------------------

  const selectedTeamIdRef = useRef("");
  const detailsRequestRef = useRef(0);

  // -----------------------------------------------
  // FETCH TEAM DETAILS
  // -----------------------------------------------

  const fetchTeamDetails = useCallback(async (teamId) => {
    const requestId = ++detailsRequestRef.current;

    if (!teamId) {
      setSelectedTeam(null);
      setDetailsError("");
      setDetailsLoading(false);
      return;
    }

    try {
      setDetailsLoading(true);
      setDetailsError("");
      setSelectedTeam(null);

      const response =
        await teamLeaderTeamService.getTeamById(teamId);

      // Prevent outdated API responses from updating state.
      if (requestId !== detailsRequestRef.current) return;

      setSelectedTeam(response);
    } catch (err) {
      if (requestId !== detailsRequestRef.current) return;

      console.error("Team details error:", err);

      setSelectedTeam(null);
      setDetailsError(getErrorMessage(err));
    } finally {
      if (requestId === detailsRequestRef.current) {
        setDetailsLoading(false);
      }
    }
  }, []);

  // -----------------------------------------------
  // FETCH ASSIGNED TEAMS
  // -----------------------------------------------

  const fetchTeams = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
          setRefreshError("");
        } else {
          setLoading(true);
          setError("");
        }

        const response = await teamLeaderTeamService.getTeams({
          skip: 0,
          limit: 100,
        });

        const items = Array.isArray(response?.items)
          ? response.items
          : [];

        setTeams(items);

        // Keep the currently selected team if it still exists.
        const currentSelectedId = selectedTeamIdRef.current;

        const nextTeam =
          items.find(
            (team) => getTeamId(team) === currentSelectedId
          ) || items[0];

        const nextTeamId = getTeamId(nextTeam);

        selectedTeamIdRef.current = nextTeamId;
        setSelectedTeamId(nextTeamId);

        if (nextTeamId) {
          await fetchTeamDetails(nextTeamId);
        } else {
          // Invalidate any pending details request.
          detailsRequestRef.current += 1;

          setSelectedTeam(null);
          setDetailsError("");
          setDetailsLoading(false);
        }
      } catch (err) {
        console.error("Team Leader teams error:", err);

        if (isRefresh) {
          // Keep previously loaded teams visible.
          setRefreshError(getErrorMessage(err));
        } else {
          setError(getErrorMessage(err));
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fetchTeamDetails]
  );

  // -----------------------------------------------
  // INITIAL FETCH
  // -----------------------------------------------

  useEffect(() => {
    fetchTeams();

    return () => {
      detailsRequestRef.current += 1;
    };
  }, [fetchTeams]);

  // -----------------------------------------------
  // SELECT TEAM
  // -----------------------------------------------

  const handleSelectTeam = useCallback(
    (teamId) => {
      if (!teamId || teamId === selectedTeamIdRef.current) {
        return;
      }

      selectedTeamIdRef.current = teamId;

      setSelectedTeamId(teamId);
      setDetailsError("");

      fetchTeamDetails(teamId);
    },
    [fetchTeamDetails]
  );

  // -----------------------------------------------
  // SEARCH TEAMS
  // -----------------------------------------------

  const filteredTeams = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return teams;

    return teams.filter((team) =>
      String(team.name || "").toLowerCase().includes(value)
    );
  }, [teams, search]);

  // -----------------------------------------------
  // HEADER ACTIONS
  // -----------------------------------------------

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

  // -----------------------------------------------
  // RENDER
  // -----------------------------------------------

  return (
    <div className="space-y-7">

      {/* PAGE HEADER */}

      <PageHeader
        title="My Team"
        description="View your assigned teams and team members."
        icon={UsersRound}
        actions={headerActions}
      />

      {/* REFRESH ERROR */}

      {refreshError && !loading && (
        <Card>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[var(--tf-danger)]">
                Unable to refresh teams
              </p>

              <p className="mt-1 text-sm text-[var(--tf-muted)]">
                {refreshError}
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchTeams(true)}
              loading={refreshing}
              disabled={refreshing}
            >
              <RefreshCw size={14} />
              Try Again
            </Button>
          </div>
        </Card>
      )}

      {/* INITIAL LOADING */}

      {loading ? (
        <LoadingState message="Loading your teams..." />
      ) : error ? (

        /* INITIAL ERROR */

        <Card>
          <div className="py-5">
            <p className="text-sm font-bold text-[var(--tf-danger)]">
              Unable to load teams
            </p>

            <p className="mt-2 text-sm text-[var(--tf-muted)]">
              {error}
            </p>

            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => fetchTeams()}
              disabled={loading}
            >
              <RefreshCw size={14} />
              Try Again
            </Button>
          </div>
        </Card>
      ) : teams.length === 0 ? (

        /* NO ASSIGNED TEAMS */

        <Card>
          <EmptyState
            icon={UsersRound}
            title="No teams assigned"
            description="You don't currently have any teams assigned to your Team Leader account. Please contact your Team Manager or Administrator."
          />
        </Card>
      ) : (
        <>
          {/* ---------------------------------------
              ASSIGNED TEAMS
          --------------------------------------- */}

          <Card>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

              {/* SECTION TITLE */}

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-[var(--tf-text)]">
                    Assigned Teams
                  </h2>

                  <Badge variant="info">
                    {teams.length}
                  </Badge>
                </div>

                <p className="mt-1 text-sm text-[var(--tf-muted)]">
                  Select a team to view its members.
                </p>
              </div>

              {/* SEARCH */}

              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search team name..."
                  aria-label="Search assigned teams"
                  className="h-10 w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] pl-9 pr-3 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10"
                />
              </div>
            </div>

            {/* TEAM CARDS */}

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredTeams.map((team) => {
                const teamId = getTeamId(team);
                const isSelected = selectedTeamId === teamId;

                return (
                  <button
                    key={teamId}
                    type="button"
                    onClick={() => handleSelectTeam(teamId)}
                    aria-pressed={isSelected}
                    aria-label={`View ${team.name || "team"} details`}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      isSelected
                        ? "border-[var(--tf-primary)] bg-[var(--tf-primary)]/5 ring-1 ring-[var(--tf-primary)]/20"
                        : "border-[var(--tf-border)] bg-[var(--tf-surface)] hover:border-[var(--tf-primary)]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">

                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
                          <UsersRound size={21} />
                        </div>

                        <h3 className="truncate text-sm font-bold text-[var(--tf-text)]">
                          {team.name || "Unnamed Team"}
                        </h3>
                      </div>

                      <Badge
                        variant={isSelected ? "info" : "neutral"}
                      >
                        {isSelected ? "Selected" : "View"}
                      </Badge>
                    </div>

                    <div className="mt-4 flex items-center justify-end border-t border-[var(--tf-border)] pt-3">
                      <span className="flex items-center gap-1 text-xs font-semibold text-[var(--tf-primary)]">
                        View team
                        <ChevronRight size={15} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* SEARCH EMPTY STATE */}

            {filteredTeams.length === 0 && (
              <div className="py-8">
                <EmptyState
                  icon={Search}
                  title="No matching teams"
                  description="Try another team name."
                />
              </div>
            )}
          </Card>

          {/* ---------------------------------------
              SELECTED TEAM DETAILS
          --------------------------------------- */}

          {selectedTeamId && (
            <section className="space-y-4">

              {/* SECTION HEADER */}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[var(--tf-text)]">
                    Team Details
                  </h2>

                  {selectedTeam?.name && !detailsLoading && (
                    <Badge variant="info">
                      {selectedTeam.name}
                    </Badge>
                  )}
                </div>

                <p className="mt-1 text-sm text-[var(--tf-muted)]">
                  Team information and member directory.
                </p>
              </div>

              {/* DETAILS LOADING */}

              {detailsLoading ? (
                <Card>
                  <LoadingState message="Loading team details..." />
                </Card>
              ) : detailsError ? (

                /* DETAILS ERROR */

                <Card>
                  <div className="py-4">
                    <p className="text-sm font-semibold text-[var(--tf-danger)]">
                      Unable to load team details
                    </p>

                    <p className="mt-2 text-sm text-[var(--tf-muted)]">
                      {detailsError}
                    </p>

                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-4"
                      onClick={() =>
                        fetchTeamDetails(selectedTeamId)
                      }
                    >
                      <RefreshCw size={14} />
                      Try Again
                    </Button>
                  </div>
                </Card>
              ) : selectedTeam ? (

                /* TEAM DETAILS COMPONENT */

                <TeamLeaderTeamDetails
                  team={selectedTeam}
                />
              ) : null}
            </section>
          )}
        </>
      )}
    </div>
  );
}
