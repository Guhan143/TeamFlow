
import projectService from "../../services/projectService";

const getMyTeamLeaderReview = (project, userId) => {
  const reviews =
    project?.completion_review?.team_leader_reviews || [];

  return reviews.find(
    (review) =>
      String(review.team_leader_id) === String(userId)
  ) || null;
};

const teamLeaderCompletionService = {
  // -----------------------------------------
  // GET PROJECTS WITH MY COMPLETION REVIEWS
  // -----------------------------------------
  getReviewProjects: async (userId, params = {}) => {
    const response = await projectService.getProjects({
      priority: params.priority || undefined,
      skip: 0,
      limit: 100,
    });

    const projects = response?.items || [];

    const items = projects
      .map((project) => ({
        ...project,
        my_team_leader_review: getMyTeamLeaderReview(
          project,
          userId
        ),
      }))
      .filter(
        (project) =>
          project.my_team_leader_review !== null &&
          project.completion_review?.status !== "not_submitted"
      )
      .filter((project) => {
        if (!params.reviewStatus) return true;

        return (
          project.completion_review?.status ===
          params.reviewStatus
        );
      })
      .filter((project) => {
        if (!params.myReviewStatus) return true;

        return (
          project.my_team_leader_review?.status ===
          params.myReviewStatus
        );
      });

    return {
      items,
      total: items.length,
      skip: 0,
      limit: 100,
    };
  },

  // -----------------------------------------
  // GET PROJECT COMPLETION DETAILS
  // -----------------------------------------
  getProjectById: async (projectId) => {
    return projectService.getProjectById(projectId);
  },

  // -----------------------------------------
  // REVIEW PROJECT COMPLETION
  // -----------------------------------------
  reviewCompletion: async (projectId, reviewData) => {
    return projectService.reviewProjectCompletionByTeamLeader(
      projectId,
      reviewData
    );
  },
};

export default teamLeaderCompletionService;
