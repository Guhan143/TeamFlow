
import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardCheck, RefreshCw } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";

import projectService from "../../../services/projectService";
import { getTeams } from "../../../services/teamService";
import { useAuthStore } from "../../../stores/authStore";

import managerReviewService from "../../services/managerReviewService";

import ManagerReviewStats from "../../components/reviews/ManagerReviewStats";
import ManagerReviewFilters from "../../components/reviews/ManagerReviewFilters";
import ManagerReviewTable from "../../components/reviews/ManagerReviewTable";
import ManagerReviewDetails from "../../components/reviews/ManagerReviewDetails";

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
  search: "",
  status: "",
  priority: "",
  project_id: "",
  team_id: "",
};

const EMPTY_STATS = {
  pending: 0,
  approved: 0,
  changesRequested: 0,
  total: 0,
};

const getErrorMessage = (error) =>
  error?.response?.data?.detail ||
  error?.response?.data?.message ||
  error?.message ||
  "Unable to load review submissions.";

export default function ManagerReviews() {
  // Get the logged-in Manager from Zustand.
  const user = useAuthStore((state) => state.user);

  // Support either ID format without assuming the backend response shape.
  const currentUserId = user?.id ?? user?._id;

  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);

  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedTask, setSelectedTask] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Load supporting project and team information.
  const loadSupportingData = useCallback(async () => {
    const [projectResult, teamResult] = await Promise.all([
      projectService.getProjects({ skip: 0, limit: 100 }),
      getTeams({ is_active: true, skip: 0, limit: 100 }),
    ]);

    setProjects(projectResult?.items || []);
    setTeams(teamResult?.items || []);
  }, []);

  // Load only submissions assigned to the logged-in Manager.
  const loadReviews = useCallback(
    async ({ showRefresh = false } = {}) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const result = await managerReviewService.getReviews({
          currentUserId,
          project_id: filters.project_id,
          team_id: filters.team_id,
        });

        setReviews(result.items || []);
        setStats(result.stats || EMPTY_STATS);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [currentUserId, filters.project_id, filters.team_id]
  );

  // Load projects and teams once.
  useEffect(() => {
    loadSupportingData().catch((err) => {
      setError(getErrorMessage(err));
    });
  }, [loadSupportingData]);

  // Reload reviews when Manager identity or project/team filters change.
  useEffect(() => {
    setCurrentPage(1);
    loadReviews();
  }, [loadReviews]);

  const handleFilterChange = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setCurrentPage(1);
  };

  // Search and filter the loaded review submissions.
  const filteredReviews = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    return reviews.filter((task) => {
      const projectName =
        projects.find(
          (project) => String(project.id) === String(task.project_id)
        )?.name || "";

      const teamName =
        teams.find(
          (team) => String(team.id) === String(task.team_id)
        )?.name || "";

      const matchesSearch =
        !search ||
        [
          task.title,
          task.description,
          projectName,
          teamName,
          task.submission?.submission_note,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(search)
          );

      const matchesStatus =
        !filters.status || task.status === filters.status;

      const matchesPriority =
        !filters.priority || task.priority === filters.priority;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [reviews, projects, teams, filters]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredReviews.length / PAGE_SIZE)
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedReviews = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;

    return filteredReviews.slice(start, start + PAGE_SIZE);
  }, [filteredReviews, safePage]);

  // Load the latest task details before opening the review panel.
  const handleViewReview = async (task) => {
    try {
      setLoadingDetails(true);
      setError("");

      const details = await managerReviewService.getReviewById(task.id);

      setSelectedTask(details);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingDetails(false);
    }
  };

  // Called after a successful Approve or Request Changes action.
  const handleReviewUpdated = async () => {
    setSelectedTask(null);
    setCurrentPage(1);

    await loadReviews({ showRefresh: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Task Reviews"
        description="Review Team Leader submissions and monitor review outcomes across your managed projects."
        icon={ClipboardCheck}
        actions={
          <Button
            variant="outline"
            onClick={() => loadReviews({ showRefresh: true })}
            disabled={loading || refreshing}
          >
            <RefreshCw
              size={16}
              className={`mr-2 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        }
      />

      <ManagerReviewStats stats={stats} />

      <Card>
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--tf-text)]">
              Submission History
            </h2>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              View pending reviews, approved tasks, and tasks requiring
              changes.
            </p>
          </div>

          <ManagerReviewFilters
            values={filters}
            onChange={handleFilterChange}
            onReset={handleResetFilters}
            projects={projects}
            teams={teams}
          />

          {error && (
            <div className="flex flex-col gap-3 rounded-lg border border-red-500/20 bg-red-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-red-500">{error}</p>

              <Button
                variant="outline"
                size="sm"
                onClick={() => loadReviews({ showRefresh: true })}
              >
                Try Again
              </Button>
            </div>
          )}

          <ManagerReviewTable
            reviews={paginatedReviews}
            loading={loading}
            error={null}
            currentPage={safePage}
            totalPages={totalPages}
            pageSize={PAGE_SIZE}
            totalItems={filteredReviews.length}
            onPageChange={setCurrentPage}
            onView={handleViewReview}
            projects={projects}
            teams={teams}
          />

          {loadingDetails && (
            <p className="text-sm text-[var(--tf-muted)]">
              Loading submission details...
            </p>
          )}
        </div>
      </Card>

      {selectedTask && (
        <ManagerReviewDetails
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onReviewed={handleReviewUpdated}
          projects={projects}
          teams={teams}
        />
      )}
    </div>
  );
}
