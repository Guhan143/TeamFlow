
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Users } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import LoadingState from "../../../components/ui/LoadingState";

import { getTeams } from "../../../services/teamService";

import managerMemberService from "../../services/managerMemberService";

import ManagerMemberStats from "../../components/members/ManagerMemberStats";
import ManagerMemberFilters from "../../components/members/ManagerMemberFilters";
import ManagerMemberTable from "../../components/members/ManagerMemberTable";
import ManagerMemberDetails from "../../components/members/ManagerMemberDetails";

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
  search: "",
  team_id: "",
  designation_id: "",
  is_active: "",
};

export default function ManagerMembers() {
  const [members, setMembers] = useState([]);
  const [summary, setSummary] = useState({});
  const [teams, setTeams] = useState([]);
  const [designations, setDesignations] = useState([]);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);

  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedMember, setSelectedMember] = useState(null);
  const [memberDetails, setMemberDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // -------------------------------------
  // LOAD REFERENCE DATA
  // -------------------------------------

  useEffect(() => {
    let active = true;

    const loadReferenceData = async () => {
      try {
        const [teamResponse, memberResponse] = await Promise.all([
          getTeams({
            is_active: true,
            skip: 0,
            limit: 100,
          }),
          managerMemberService.getMembers({
            skip: 0,
            limit: 100,
          }),
        ]);

        if (!active) return;

        setTeams(teamResponse?.items || []);

        const uniqueDesignations = new Map();

        (memberResponse?.items || []).forEach((member) => {
          if (member.designation_id && member.designation) {
            uniqueDesignations.set(member.designation_id, {
              id: member.designation_id,
              name: member.designation,
            });
          }
        });

        setDesignations(
          Array.from(uniqueDesignations.values()).sort((a, b) =>
            a.name.localeCompare(b.name)
          )
        );
      } catch (err) {
        console.error("Failed to load member reference data:", err);
      }
    };

    loadReferenceData();

    return () => {
      active = false;
    };
  }, []);

  // -------------------------------------
  // FETCH MEMBERS
  // -------------------------------------

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await managerMemberService.getMembers({
        ...filters,
        is_active:
          filters.is_active === ""
            ? undefined
            : filters.is_active,
        skip: (currentPage - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      });

      setMembers(response?.items || []);
      setTotalItems(response?.total || 0);
      setSummary(response?.summary || {});
    } catch (err) {
      console.error("Failed to fetch manager members:", err);

      setMembers([]);
      setTotalItems(0);
      setSummary({});

      setError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to load team members."
      );
    } finally {
      setLoading(false);
    }
  }, [filters, currentPage]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  // -------------------------------------
  // FILTER HANDLERS
  // -------------------------------------

  const handleFilterChange = useCallback((key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setCurrentPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setCurrentPage(1);
  }, []);

  // -------------------------------------
  // OPEN MEMBER DETAILS
  // -------------------------------------

  const handleViewMember = useCallback(async (member) => {
    setSelectedMember(member);
    setMemberDetails(null);
    setDetailsLoading(true);

    try {
      const response = await managerMemberService.getMemberById(
        member.id
      );

      setMemberDetails(response);
    } catch (err) {
      console.error("Failed to load member details:", err);

      setMemberDetails({
        ...member,
        detail_error:
          err.response?.data?.detail ||
          "Unable to load complete member details.",
      });
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  const closeMemberDetails = useCallback(() => {
    setSelectedMember(null);
    setMemberDetails(null);
    setDetailsLoading(false);
  }, []);

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / PAGE_SIZE)
  );

  if (loading && members.length === 0 && !error) {
    return <LoadingState message="Loading team members..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Members"
        description="View your managed teams, member profiles, professional skills and task performance."
        icon={Users}
        actions={
          <Button
            variant="outline"
            onClick={fetchMembers}
            loading={loading}
            disabled={loading}
          >
            <RefreshCw size={16} className="mr-2" />
            Refresh
          </Button>
        }
      />

      <ManagerMemberStats summary={summary} />

      <Card>
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--tf-text)]">
              Member Directory
            </h2>
            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              Members assigned to teams under your management.
            </p>
          </div>

          <ManagerMemberFilters
            teams={teams}
            designations={designations}
            values={filters}
            onChange={handleFilterChange}
            onReset={handleResetFilters}
          />

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-600"
            >
              {error}
              <button
                type="button"
                onClick={fetchMembers}
                className="ml-2 font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          <ManagerMemberTable
            members={members}
            loading={loading}
            error={null}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={PAGE_SIZE}
            totalItems={totalItems}
            onPageChange={setCurrentPage}
            onRetry={fetchMembers}
            onView={handleViewMember}
          />
        </div>
      </Card>

      {selectedMember && (
        <ManagerMemberDetails
          member={memberDetails || selectedMember}
          loading={detailsLoading}
          onClose={closeMemberDetails}
        />
      )}
    </div>
  );
}
