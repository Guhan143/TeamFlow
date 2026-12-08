import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  FileCheck2,
  RefreshCw,
} from "lucide-react";

import { useAuthStore } from "../../../stores/authStore";
import submissionService from "../../../services/submissionService";

import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";
import LoadingState from "../../../components/ui/LoadingState";

import MemberSubmissionKpiCards from "../../components/submissions/MemberSubmissionKpiCards";
import MemberSubmissionFilters from "../../components/submissions/MemberSubmissionFilters";
import MemberSubmissionTable from "../../components/submissions/MemberSubmissionTable";
import MemberSubmissionDetailsModal from "../../components/submissions/MemberSubmissionDetailsModal";

import {
  filterSubmissions,
  getOwnSubmissions,
  getTaskId,
  getUniqueFilterOptions,
} from "../../../components/submissions/submissionUtils";

const PAGE_SIZE = 10;

const EMPTY_FILTERS = {
  search: "",
  status: "",
  project_id: "",
  team_id: "",
  dateRange: {
    from: "",
    to: "",
  },
};

const getErrorMessage = (error) =>
  error?.response?.data?.detail ||
  error?.response?.data?.message ||
  error?.message ||
  "Unable to load your submissions.";

export default function MemberSubmissions() {
  const user = useAuthStore((state) => state.user);

  const [records, setRecords] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [selectedTask, setSelectedTask] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // -------------------------------------------
  // LOAD SUBMISSION RECORDS
  // -------------------------------------------

  const loadSubmissions = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response =
        await submissionService.getSubmissionRecords();

      const items = Array.isArray(response?.items)
        ? response.items
        : [];

      setRecords(items);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  // -------------------------------------------
  // ONLY THE LOGGED-IN MEMBER'S SUBMISSIONS
  // -------------------------------------------

  const ownRecords = useMemo(
    () => getOwnSubmissions(records, user),
    [records, user],
  );

  // -------------------------------------------
  // FILTER OPTIONS
  // -------------------------------------------

  const projectOptions = useMemo(
    () =>
      getUniqueFilterOptions(
        ownRecords,
        "project_id",
        "project_name",
      ),
    [ownRecords],
  );

  const teamOptions = useMemo(
    () =>
      getUniqueFilterOptions(
        ownRecords,
        "team_id",
        "team_name",
      ),
    [ownRecords],
  );

  // -------------------------------------------
  // FILTER SUBMISSIONS
  // -------------------------------------------

  const filteredRecords = useMemo(
    () => filterSubmissions(ownRecords, filters),
    [ownRecords, filters],
  );

  // -------------------------------------------
  // PAGINATION
  // -------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRecords.length / PAGE_SIZE),
  );

  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;

    return filteredRecords.slice(
      start,
      start + PAGE_SIZE,
    );
  }, [filteredRecords, page]);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  // -------------------------------------------
  // FILTER HANDLERS
  // -------------------------------------------

  const handleFilterChange = useCallback((key, value) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({
      ...EMPTY_FILTERS,
      dateRange: {
        from: "",
        to: "",
      },
    });
  }, []);

  // -------------------------------------------
  // DETAILS
  // -------------------------------------------

  const openDetails = async (task) => {
    setSelectedTask(task);
    setDetailsOpen(true);

    // Fetch the latest enriched task information.
    const taskId = getTaskId(task);

    if (!taskId) return;

    try {
      const latestTask =
        await submissionService.getTaskById(taskId);

      // Verify ownership again before displaying details.
      const latestOwnRecords = getOwnSubmissions(
        [latestTask],
        user,
      );

      if (latestOwnRecords.length > 0) {
        setSelectedTask(latestOwnRecords[0]);
      }
    } catch (requestError) {
      console.error(
        "Unable to refresh submission details:",
        requestError,
      );
    }
  };

  const closeDetails = () => {
    setDetailsOpen(false);
    setSelectedTask(null);
  };

  // -------------------------------------------
  // LOADING
  // -------------------------------------------

  if (loading) {
    return (
      <LoadingState
        message="Loading your submissions..."
        fullPage
      />
    );
  }

  // -------------------------------------------
  // PAGE
  // -------------------------------------------

  return (
    <div className="space-y-6 pb-8">

      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
            <FileCheck2 size={22} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-[var(--tf-text)]">
                My Submissions
              </h1>

              <Badge variant="info">
                Member
              </Badge>
            </div>

            <p className="mt-1 max-w-2xl text-sm text-[var(--tf-muted)]">
              Track your submitted tasks, review decisions,
              feedback, and submission history.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          onClick={() => loadSubmissions(true)}
          loading={refreshing}
          disabled={refreshing}
        >
          <RefreshCw size={16} />
          Refresh
        </Button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-4 text-sm text-[var(--tf-danger)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>{error}</p>

            <Button
              size="sm"
              variant="outline"
              onClick={() => loadSubmissions(true)}
            >
              Try Again
            </Button>
          </div>
        </div>
      )}

      {/* KPI CARDS */}

      <MemberSubmissionKpiCards
        tasks={ownRecords}
      />

      {/* SUBMISSIONS TABLE */}

      <div className="overflow-hidden rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)]">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--tf-border)] px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-[var(--tf-text)]">
              Submission History
            </h2>

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              View your submitted tasks and their current review status.
            </p>
          </div>

          <Badge variant="neutral">
            {ownRecords.length} submissions
          </Badge>
        </div>

        <div className="space-y-4 p-4">

          <MemberSubmissionFilters
            values={filters}
            onChange={handleFilterChange}
            onReset={handleResetFilters}
            projects={projectOptions}
            teams={teamOptions}
          />

          <MemberSubmissionTable
            tasks={paginatedRecords}
            loading={false}
            error=""
            onRetry={() => loadSubmissions(true)}
            onView={openDetails}
            onReview={undefined}
            canReview={false}
            adminMode={false}
            reviewLabel="View"
            currentPage={page}
            totalPages={totalPages}
            totalItems={filteredRecords.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            emptyTitle="No submissions found"
            emptyDescription={
              ownRecords.length === 0
                ? "Tasks you submit for review will appear here."
                : "No submissions match your selected filters."
            }
          />

        </div>
      </div>

      {/* DETAILS MODAL */}

      <MemberSubmissionDetailsModal
        open={detailsOpen}
        task={selectedTask}
        onClose={closeDetails}
      />

    </div>
  );
}