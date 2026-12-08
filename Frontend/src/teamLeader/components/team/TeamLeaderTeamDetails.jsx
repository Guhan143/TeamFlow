
import {
  useMemo,
  useState,
  useCallback,
  useEffect,
} from "react";

import {
  UsersRound,
  UserRound,
  Search,
  RotateCcw,
  Filter,
} from "lucide-react";

import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";

import TeamLeaderTeamKpiCards from "./TeamLeaderTeamKpiCards";
import TeamLeaderTeamFilters from "./TeamLeaderTeamFilters";
import TeamLeaderTeamMembersTable from "./TeamLeaderTeamTable";
import TeamLeaderMemberDetailsModal from "./TeamLeaderMemberDetailsModal";

// =====================================================
// HELPERS
// =====================================================

const getDesignation = (member = {}) => {
  if (typeof member.designation === "string") {
    return member.designation;
  }

  return (
    member.designation?.name ||
    member.designation_name ||
    ""
  );
};

const getMemberSkills = (member = {}) => {
  const skills = member.skill_details || member.skills || [];

  if (!Array.isArray(skills)) return [];

  return skills
    .map((skill) => {
      if (typeof skill === "string") return skill;

      return skill?.name || skill?.title || "";
    })
    .filter(Boolean);
};

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function TeamLeaderTeamDetails({ team }) {
  const [filters, setFilters] = useState({
    search: "",
    designation: "",
  });

  const [selectedMember, setSelectedMember] = useState(null);

  // ---------------------------------------------------
  // TEAM MEMBERS
  // ---------------------------------------------------

  const members = useMemo(() => {
    return Array.isArray(team?.members)
      ? team.members
      : [];
  }, [team?.members]);

  // ---------------------------------------------------
  // RESET FILTERS WHEN TEAM CHANGES
  // ---------------------------------------------------

  useEffect(() => {
    setFilters({
      search: "",
      designation: "",
    });

    setSelectedMember(null);
  }, [team?.id]);

  // ---------------------------------------------------
  // DESIGNATION OPTIONS
  // ---------------------------------------------------

  const designationOptions = useMemo(() => {
    const designations = members
      .map(getDesignation)
      .filter(Boolean);

    return [...new Set(designations)]
      .sort((a, b) => a.localeCompare(b))
      .map((designation) => ({
        label: designation,
        value: designation,
      }));
  }, [members]);

  // ---------------------------------------------------
  // FILTER MEMBERS
  // ---------------------------------------------------

  const filteredMembers = useMemo(() => {
    const searchValue = filters.search
      .trim()
      .toLowerCase();

    return members.filter((member) => {
      const designation = getDesignation(member);

      const skills = getMemberSkills(member).join(" ");

      const searchableValues = [
        member.name,
        member.email,
        member.phone,
        designation,
        skills,
      ];

      const matchesSearch =
        !searchValue ||
        searchableValues.some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(searchValue)
        );

      const matchesDesignation =
        !filters.designation ||
        designation === filters.designation;

      return matchesSearch && matchesDesignation;
    });
  }, [members, filters]);

  // ---------------------------------------------------
  // FILTER HANDLERS
  // ---------------------------------------------------

  const handleFilterChange = useCallback((key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({
      search: "",
      designation: "",
    });
  }, []);

  const handleViewMember = useCallback((member) => {
    setSelectedMember(member);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedMember(null);
  }, []);

  // ---------------------------------------------------
  // EMPTY TEAM
  // ---------------------------------------------------

  if (!team) return null;

  const hasActiveFilters =
    Boolean(filters.search.trim()) ||
    Boolean(filters.designation);

  // ---------------------------------------------------
  // RENDER
  // ---------------------------------------------------

  return (
    <div className="space-y-6">

      {/* =============================================
          TEAM HEADER
      ============================================= */}

      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              <UsersRound size={23} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--tf-muted)]">
                Selected Team
              </p>

              <h2 className="mt-1 truncate text-lg font-bold text-[var(--tf-text)]">
                {team.name || "My Team"}
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                View team members and their skills
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="info">
              <UserRound size={13} className="mr-1 inline" />
              {members.length} Members
            </Badge>

            {team.is_active === true && (
              <Badge variant="success">
                Active Team
              </Badge>
            )}

            {team.is_active === false && (
              <Badge variant="neutral">
                Inactive Team
              </Badge>
            )}
          </div>
        </div>
      </Card>

      {/* =============================================
          MEMBER KPI CARDS
      ============================================= */}

      <TeamLeaderTeamKpiCards members={members} />

      {/* =============================================
          TEAM MEMBERS
      ============================================= */}

      <section className="space-y-4">

        {/* Section Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-[var(--tf-text)]">
              Team Members
            </h3>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              Explore member profiles, designations and skills.
            </p>
          </div>

          <Badge variant="neutral">
            Showing {filteredMembers.length} of {members.length}
          </Badge>
        </div>

        {/* Filters */}
        <TeamLeaderTeamFilters
          values={filters}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
          designationOptions={designationOptions}
        />

        {/* Filter Summary */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-3">
            <div className="flex items-center gap-2 text-sm text-[var(--tf-muted)]">
              <Filter size={15} />

              <span>
                {filteredMembers.length} matching members
              </span>
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              className="flex items-center gap-1.5 text-xs font-semibold text-[var(--tf-primary)] transition hover:opacity-80"
            >
              <RotateCcw size={13} />
              Clear filters
            </button>
          </div>
        )}

        {/* Members Table */}
        {filteredMembers.length > 0 ? (
          <TeamLeaderTeamMembersTable
            members={filteredMembers}
            onViewMember={handleViewMember}
          />
        ) : (
          <Card>
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="rounded-full bg-[var(--tf-surface-secondary)] p-4">
                {hasActiveFilters ? (
                  <Search
                    size={25}
                    className="text-[var(--tf-muted)]"
                  />
                ) : (
                  <UsersRound
                    size={25}
                    className="text-[var(--tf-muted)]"
                  />
                )}
              </div>

              <h4 className="mt-4 text-sm font-bold text-[var(--tf-text)]">
                {hasActiveFilters
                  ? "No matching members"
                  : "No team members yet"}
              </h4>

              <p className="mt-1 max-w-sm text-sm text-[var(--tf-muted)]">
                {hasActiveFilters
                  ? "Try changing your search or designation filter."
                  : "Members assigned to this team will appear here."}
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 flex items-center gap-2 rounded-lg bg-[var(--tf-primary)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
                >
                  <RotateCcw size={14} />
                  Reset Filters
                </button>
              )}
            </div>
          </Card>
        )}
      </section>

      {/* =============================================
          MEMBER DETAILS MODAL
      ============================================= */}

      <TeamLeaderMemberDetailsModal
        member={selectedMember}
        onClose={handleCloseModal}
      />
    </div>
  );
}
