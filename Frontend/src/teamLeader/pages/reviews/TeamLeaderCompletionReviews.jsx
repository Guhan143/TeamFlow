
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ClipboardCheck,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import LoadingState from "../../../components/ui/LoadingState";

import { useAuthStore } from "../../../stores/authStore";

import teamLeaderCompletionService from "../../services/teamLeaderCompletionService";

import TeamLeaderCompletionStats from "../../components/reviews/TeamLeaderCompletionStats";
import TeamLeaderCompletionFilters from "../../components/reviews/TeamLeaderCompletionFilters";
import TeamLeaderCompletionTable from "../../components/reviews/TeamLeaderCompletionTable";
import TeamLeaderCompletionDetails from "../../components/reviews/TeamLeaderCompletionDetails";
import TeamLeaderCompletionTimeline from "../../components/reviews/TeamLeaderCompletionTimeline";
import TeamLeaderCompletionReviewModal from "../../components/reviews/TeamLeaderCompletionReviewModal";

const PAGE_SIZE = 10;

const initialFilters = {
  search: "",
  reviewStatus: "",
  myReviewStatus: "",
};

export default function TeamLeaderCompletionReviews() {
  const user = useAuthStore((state) => state.user);

  const userId = user?.id || user?._id;

  const [projects, setProjects] = useState([]);

  const [filters, setFilters] = useState(initialFilters);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  const [selectedProject, setSelectedProject] = useState(null);

  const [showReviewModal, setShowReviewModal] = useState(false);

  // --------------------------------------------------
  // FETCH COMPLETION REVIEW PROJECTS
  // --------------------------------------------------

  const fetchProjects = useCallback(
    async (showLoader = true) => {
      if (!userId) {
        setProjects([]);
        setError("Unable to identify your logged-in account.");
        setLoading(false);
        return;
      }

      try {
        if (showLoader) {
          setLoading(true);
        } else {
          setRefreshing(true);
        }

        setError("");

        const response =
          await teamLeaderCompletionService.getReviewProjects(
            userId
          );

        setProjects(response?.items || []);
      } catch (err) {
        console.error(
          "Failed to fetch completion reviews:",
          err
        );

        setError(
          err.response?.data?.detail ||
            "Unable to load project completion reviews."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // --------------------------------------------------
  // FILTER CHANGE
  // --------------------------------------------------

  const handleFilterChange = useCallback(
    (key, value) => {
      setFilters((previous) => ({
        ...previous,
        [key]: value,
      }));

      setCurrentPage(1);
    },
    []
  );

  const handleResetFilters = () => {
    setFilters(initialFilters);
    setCurrentPage(1);
  };

  // --------------------------------------------------
  // SEARCH AND FILTER PROJECTS
  // --------------------------------------------------

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const search = filters.search
        .trim()
        .toLowerCase();

      const projectName =
        project.name ||
        project.project_name ||
        "";

      const submittedBy =
        project.completion_review?.submitted_by_name || "";

      const teamNames = (
        project.completion_review?.team_leader_reviews || []
      )
        .map((review) => review.team_name || "")
        .join(" ");

      const matchesSearch =
        !search ||
        projectName.toLowerCase().includes(search) ||
        submittedBy.toLowerCase().includes(search) ||
        teamNames.toLowerCase().includes(search);

      const matchesReviewStatus =
        !filters.reviewStatus ||
        project.completion_review?.status ===
          filters.reviewStatus;

      const matchesMyReviewStatus =
        !filters.myReviewStatus ||
        project.my_team_leader_review?.status ===
          filters.myReviewStatus;

      return (
        matchesSearch &&
        matchesReviewStatus &&
        matchesMyReviewStatus
      );
    });
  }, [projects, filters]);

  // --------------------------------------------------
  // LOCAL PAGINATION
  // --------------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProjects.length / PAGE_SIZE)
  );

  const paginatedProjects = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;

    return filteredProjects.slice(
      startIndex,
      startIndex + PAGE_SIZE
    );
  }, [filteredProjects, currentPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // --------------------------------------------------
  // OPEN PROJECT DETAILS
  // --------------------------------------------------

  const handleViewProject = (project) => {
    setSelectedProject(project);
    setShowReviewModal(false);
    setSuccessMessage("");
  };

  const handleCloseDetails = () => {
    setSelectedProject(null);
  };

  // --------------------------------------------------
  // OPEN REVIEW MODAL
  // --------------------------------------------------

  const handleOpenReview = (project) => {
    setSelectedProject(project);
    setShowReviewModal(true);
  };

  const handleCloseReview = () => {
    if (submitting) return;

    setShowReviewModal(false);
  };

  // --------------------------------------------------
  // SUBMIT TEAM LEADER REVIEW
  // --------------------------------------------------

  const handleSubmitReview = async (reviewData) => {
    if (!selectedProject) return;

    const projectId =
      selectedProject.id || selectedProject._id;

    if (!projectId) {
      setError("Project ID is missing.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccessMessage("");

      await teamLeaderCompletionService.reviewCompletion(
        projectId,
        reviewData
      );

      setShowReviewModal(false);
      setSelectedProject(null);

      const messages = {
        approved: "Project completion approved successfully.",
        on_hold: "Project review placed on hold.",
        changes_requested:
          "Changes requested successfully.",
      };

      setSuccessMessage(
        messages[reviewData.decision] ||
          "Review submitted successfully."
      );

      await fetchProjects(false);
    } catch (err) {
      console.error(
        "Failed to submit completion review:",
        err
      );

      setError(
        err.response?.data?.detail ||
          "Unable to submit the review. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // REFRESH
  // --------------------------------------------------

  const handleRefresh = () => {
    setSuccessMessage("");
    fetchProjects(false);
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="tf-anim-fade space-y-6">
      <PageHeader
        title="Project Completion Reviews"
        description="Review project completion submissions from your assigned teams."
        icon={ClipboardCheck}
        actions={
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={loading || refreshing}
          >
            <RefreshCw
              size={16}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
            Refresh
          </Button>
        }
      />

      {/* SUCCESS MESSAGE */}
      {successMessage && (
        <div className="rounded-xl border border-[var(--tf-success)]/30 bg-[var(--tf-success)]/5 px-4 py-3 text-sm font-medium text-[var(--tf-success)]">
          {successMessage}
        </div>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-[var(--tf-danger)]">
            {error}
          </p>

          <Button
            size="sm"
            variant="outline"
            onClick={() => fetchProjects()}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* DETAILS VIEW */}
      {selectedProject ? (
        <>
          <div>
            <Button
              variant="ghost"
              onClick={handleCloseDetails}
            >
              <ArrowLeft size={16} />
              Back to Reviews
            </Button>
          </div>

          <TeamLeaderCompletionDetails
            project={selectedProject}
            onReview={handleOpenReview}
            onClose={handleCloseDetails}
          />

          <TeamLeaderCompletionTimeline
            history={
              selectedProject.completion_review
                ?.review_history || []
            }
            submittedAt={
              selectedProject.completion_review?.submitted_at
            }
            submittedBy={
              selectedProject.completion_review
                ?.submitted_by_name
            }
          />
        </>
      ) : (
        <>
          {/* STATISTICS */}
          {!loading && (
            <TeamLeaderCompletionStats
              projects={projects}
              total={projects.length}
            />
          )}

          {/* FILTERS */}
          <TeamLeaderCompletionFilters
            values={filters}
            onChange={handleFilterChange}
            onReset={handleResetFilters}
          />

          {/* REVIEW TABLE */}
          {loading ? (
            <Card>
              <LoadingState message="Loading completion reviews..." />
            </Card>
          ) : (
            <TeamLeaderCompletionTable
              projects={paginatedProjects}
              loading={false}
              error=""
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={PAGE_SIZE}
              totalItems={filteredProjects.length}
              onPageChange={setCurrentPage}
              onView={handleViewProject}
              onReview={handleOpenReview}
              onRetry={() => fetchProjects()}
            />
          )}
        </>
      )}

      {/* REVIEW MODAL */}
      <TeamLeaderCompletionReviewModal
        open={showReviewModal}
        project={selectedProject}
        loading={submitting}
        onClose={handleCloseReview}
        onSubmit={handleSubmitReview}
      />
    </div>
  );
}
