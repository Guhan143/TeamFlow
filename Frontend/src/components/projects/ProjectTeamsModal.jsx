
import { useEffect, useMemo, useState } from "react";

import {
  X,
  Users,
  Search,
  CheckCircle2,
  UsersRound,
} from "lucide-react";

import Button from "../ui/Button";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";

const getId = (item) => {
  if (item === null || item === undefined) return "";

  if (typeof item === "string" || typeof item === "number") {
    return String(item);
  }

  if (typeof item === "object") {
    const value =
      item.id ??
      item._id ??
      item.team_id ??
      item.$oid;

    if (value && typeof value === "object") {
      return getId(value);
    }

    return value ? String(value) : "";
  }

  return "";
};

const ProjectTeamsModal = ({
  isOpen,
  onClose,
  onSubmit,
  project = null,
  teams = [],
  loading = false,
}) => {
  const [selectedTeams, setSelectedTeams] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !project) return;

    const initialIds = (project.team_ids || [])
      .map(getId)
      .filter(Boolean);

    setSelectedTeams([...new Set(initialIds)]);
    setSearch("");
    setError("");
  }, [isOpen, project]);

  const filteredTeams = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return teams;

    return teams.filter((team) => {
      const name = team.name || "";
      const description = team.description || "";

      return (
        name.toLowerCase().includes(query) ||
        description.toLowerCase().includes(query)
      );
    });
  }, [teams, search]);

  if (!isOpen || !project) return null;

  const handleClose = () => {
    if (!loading) onClose?.();
  };

  const toggleTeam = (teamId) => {
    if (!teamId || loading) return;

    setSelectedTeams((previous) =>
      previous.includes(teamId)
        ? previous.filter((id) => id !== teamId)
        : [...previous, teamId],
    );

    setError("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (loading) return;

    if (selectedTeams.length === 0) {
      setError("A project must have at least one assigned team.");
      return;
    }

    onSubmit?.({
      team_ids: selectedTeams,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-teams-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3">
              <UsersRound
                size={22}
                className="text-[var(--tf-primary)]"
              />
            </div>

            <div>
              <h2
                id="project-teams-title"
                className="text-lg font-bold text-[var(--tf-text)]"
              >
                Manage Project Teams
              </h2>

              <p className="text-sm text-[var(--tf-muted)]">
                {project.name}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClose}
            disabled={loading}
            aria-label="Close team management"
          >
            <X size={20} />
          </Button>
        </div>

        {/* Summary */}
        <div className="flex items-center justify-between border-b border-[var(--tf-border)] px-6 py-4">
          <div className="flex items-center gap-2 text-sm text-[var(--tf-muted)]">
            <Users size={17} />
            Selected Teams
          </div>

          <Badge variant="info">
            {selectedTeams.length} selected
          </Badge>
        </div>

        {/* Search */}
        <div className="px-6 pt-5">
          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search teams..."
              disabled={loading}
              className="h-11 w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg)] pl-10 pr-4 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)] disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
        </div>

        {/* Team List */}
        <form
          id="project-teams-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-3 overflow-y-auto px-6 py-5"
        >
          {filteredTeams.length > 0 ? (
            filteredTeams.map((team) => {
              const teamId = getId(team);

              if (!teamId) return null;

              const isSelected = selectedTeams.includes(teamId);

              return (
                <label
                  key={teamId}
                  className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl border p-4 transition ${
                    isSelected
                      ? "border-[var(--tf-primary)] bg-[var(--tf-primary)]/5"
                      : "border-[var(--tf-border)] hover:bg-[var(--tf-surface-secondary)]"
                  } ${loading ? "cursor-not-allowed opacity-60" : ""}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--tf-surface-secondary)]">
                      <Users
                        size={19}
                        className="text-[var(--tf-muted)]"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--tf-text)]">
                        {team.name || "Unnamed Team"}
                      </p>

                      <p className="mt-1 truncate text-xs text-[var(--tf-muted)]">
                        {team.description || "Team"}
                      </p>

                      {Array.isArray(team.member_ids) && (
                        <p className="mt-1 text-xs text-[var(--tf-muted)]">
                          {team.member_ids.length} members
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    {isSelected && (
                      <CheckCircle2
                        size={19}
                        className="text-[var(--tf-primary)]"
                      />
                    )}

                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleTeam(teamId)}
                      disabled={loading}
                      aria-label={`Assign ${team.name || "team"}`}
                      className="h-4 w-4 accent-[var(--tf-primary)]"
                    />
                  </div>
                </label>
              );
            })
          ) : (
            <EmptyState
              icon={UsersRound}
              title="No Teams Found"
              description={
                search
                  ? "Try another search term."
                  : "There are no available teams to assign."
              }
            />
          )}

          {error && (
            <div className="rounded-lg bg-[var(--tf-danger)]/10 p-3 text-sm text-[var(--tf-danger)]">
              {error}
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-[var(--tf-border)] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--tf-muted)]">
            At least one team must remain assigned.
          </p>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={loading}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              form="project-teams-form"
              variant="primary"
              loading={loading}
              disabled={loading}
            >
              Save Teams
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectTeamsModal;
