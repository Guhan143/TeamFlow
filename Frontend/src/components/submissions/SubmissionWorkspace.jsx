
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardCheck,
  RefreshCw,
  ShieldCheck,
  Inbox,
  FileClock,
} from "lucide-react";

import { useAuthStore } from "../../stores/authStore";
import submissionService from "../../services/submissionService";

import Button from "../ui/Button";
import Badge from "../ui/Badge";
import LoadingState from "../ui/LoadingState";

import SubmissionFilters from "./SubmissionFilters";
import SubmissionKpiCards from "./SubmissionKpiCards";
import SubmissionTable from "./SubmissionTable";
import SubmissionDetailsModal from "./SubmissionDetailsModal";
import SubmissionReviewModal from "./SubmissionReviewModal";

import {
  filterSubmissions,
  getIncomingSubmissions,
  getOwnSubmissions,
  getUniqueFilterOptions,
  getTaskId,
} from "./submissionUtils";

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

function getErrorMessage(error) {
  return (
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong while loading submissions."
  );
}

function TabButton({ active, icon: Icon, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
        active
          ? "border-[var(--tf-primary)] text-[var(--tf-primary)]"
          : "border-transparent text-[var(--tf-muted)] hover:text-[var(--tf-text)]"
      }`}
    >
      <Icon size={16} />
      {children}
    </button>
  );
}

export default function SubmissionWorkspace({
  role,
  adminMode = false,
  title,
  description,
}) {
  const user = useAuthStore((state) => state.user);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState(
    adminMode ? "all" : "incoming",
  );

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [selectedTask, setSelectedTask] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);

  const loadSubmissions = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const result = await submissionService.getSubmissionRecords();
      setRecords(Array.isArray(result?.items) ? result.items : []);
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

  const incomingRecords = useMemo(
    () =>
      adminMode
        ? records
        : getIncomingSubmissions(records, user, role),
    [records, user, role, adminMode],
  );

  const ownRecords = useMemo(
    () => getOwnSubmissions(records, user),
    [records, user],
  );

  const visibleRecords = useMemo(() => {
    if (adminMode) {
      if (activeTab === "pending") {
        return records.filter((task) => task.status === "review");
      }

      if (activeTab === "history") {
        return records.filter((task) =>
          ["completed", "changes_requested"].includes(task.status),
        );
      }

      return records;
    }

    return activeTab === "mine" ? ownRecords : incomingRecords;
  }, [
    records,
    activeTab,
    adminMode,
    incomingRecords,
    ownRecords,
  ]);

  const projectOptions = useMemo(
    () => getUniqueFilterOptions(records, "project_id", "project_name"),
    [records],
  );

  const teamOptions = useMemo(
    () => getUniqueFilterOptions(records, "team_id", "team_name"),
    [records],
  );

  const filteredRecords = useMemo(
    () => filterSubmissions(visibleRecords, filters),
    [visibleRecords, filters],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRecords.length / PAGE_SIZE),
  );

  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, page]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, filters]);

  const handleFilterChange = useCallback((key, value) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({
      ...EMPTY_FILTERS,
      dateRange: { from: "", to: "" },
    });
  }, []);

  const openDetails = (task) => {
    setSelectedTask(task);
    setDetailsOpen(true);
  };

  const openReview = (task) => {
    setSelectedTask(task);
    setDetailsOpen(false);
    setReviewOpen(true);
  };

  const closeReview = () => {
    if (reviewLoading) return;
    setReviewOpen(false);
    setSelectedTask(null);
  };

  const handleReviewSubmit = async (payload) => {
    const taskId = getTaskId(selectedTask);

    if (!taskId) return;

    setReviewLoading(true);

    try {
      if (adminMode) {
        await submissionService.adminReviewTask(taskId, payload);
      } else {
        await submissionService.reviewTask(taskId, payload);
      }

      setReviewOpen(false);
      setSelectedTask(null);
      await loadSubmissions(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setReviewLoading(false);
    }
  };

  const headingIcon = adminMode ? ShieldCheck : ClipboardCheck;

  if (loading) {
    return <LoadingState message="Loading submissions..." fullPage />;
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
            {(() => {
              const Icon = headingIcon;
              return <Icon size={22} />;
            })()}
          </div>

          <div>
            <h1 className="text-xl font-bold text-[var(--tf-text)]">
              {title}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[var(--tf-muted)]">
              {description}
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

      {error && (
        <div className="rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-4 text-sm text-[var(--tf-danger)]">
          {error}
        </div>
      )}

      <SubmissionKpiCards tasks={records} />

      <div className="overflow-hidden rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)]">
        <div className="flex flex-wrap border-b border-[var(--tf-border)] px-2">
          {adminMode ? (
            <>
              <TabButton
                active={activeTab === "all"}
                icon={ClipboardCheck}
                onClick={() => setActiveTab("all")}
              >
                All Submissions
                <Badge variant="neutral">{records.length}</Badge>
              </TabButton>

              <TabButton
                active={activeTab === "pending"}
                icon={Inbox}
                onClick={() => setActiveTab("pending")}
              >
                Waiting for Review
              </TabButton>

              <TabButton
                active={activeTab === "history"}
                icon={FileClock}
                onClick={() => setActiveTab("history")}
              >
                Review History
              </TabButton>
            </>
          ) : (
            <>
              <TabButton
                active={activeTab === "incoming"}
                icon={Inbox}
                onClick={() => setActiveTab("incoming")}
              >
                Review Inbox
                <Badge variant="warning">
                  {incomingRecords.length}
                </Badge>
              </TabButton>

              <TabButton
                active={activeTab === "mine"}
                icon={FileClock}
                onClick={() => setActiveTab("mine")}
              >
                My Submissions
                <Badge variant="neutral">{ownRecords.length}</Badge>
              </TabButton>
            </>
          )}
        </div>

        <div className="space-y-4 p-4">
          <SubmissionFilters
            values={filters}
            onChange={handleFilterChange}
            onReset={handleResetFilters}
            projects={projectOptions}
            teams={teamOptions}
          />

          <SubmissionTable
            tasks={paginatedRecords}
            loading={false}
            error=""
            onRetry={() => loadSubmissions(true)}
            onView={openDetails}
            onReview={openReview}
            canReview={adminMode || activeTab === "incoming"}
            adminMode={adminMode}
            reviewLabel={adminMode ? "Override" : "Review"}
            currentPage={page}
            totalPages={totalPages}
            totalItems={filteredRecords.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            emptyTitle={
              adminMode
                ? "No submissions found"
                : activeTab === "mine"
                  ? "No personal submissions"
                  : "No submissions waiting for you"
            }
            emptyDescription={
              adminMode
                ? "There are no records matching the selected filters."
                : activeTab === "mine"
                  ? "Tasks you submit for review will appear here."
                  : "New submissions assigned to you will appear here."
            }
          />
        </div>
      </div>

      <SubmissionDetailsModal
        open={detailsOpen}
        task={selectedTask}
        onClose={() => {
          setDetailsOpen(false);
          setSelectedTask(null);
        }}
        onReview={openReview}
        canReview={!adminMode && activeTab === "incoming"}
        canAdminOverride={adminMode}
      />

      <SubmissionReviewModal
        open={reviewOpen}
        task={selectedTask}
        onClose={closeReview}
        onSubmit={handleReviewSubmit}
        loading={reviewLoading}
        adminMode={adminMode}
      />
    </div>
  );
}
