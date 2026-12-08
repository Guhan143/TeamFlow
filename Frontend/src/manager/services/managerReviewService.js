
import taskService from "../../services/taskService";

const REVIEW_STATUSES = [
  "review",
  "completed",
  "changes_requested",
];

const managerReviewService = {
  getReviews: async (params = {}) => {
    const { currentUserId, project_id, team_id } = params;

    if (!currentUserId) {
      throw new Error("Manager user ID is required to load reviews.");
    }

    // Fetch tasks across the three review-related statuses.
    const results = await Promise.all(
      REVIEW_STATUSES.map((status) =>
        taskService.getTasks({
          skip: 0,
          limit: 100,
          project_id: project_id || undefined,
          team_id: team_id || undefined,
          status,
        })
      )
    );

    // Combine the task results.
    const allItems = results.flatMap(
      (result) => result.items || []
    );

    // Keep only submissions assigned to the logged-in Manager.
    const items = allItems.filter((task) => {
      const submission = task.submission;

      return (
        submission?.reviewer_id &&
        String(submission.reviewer_id) === String(currentUserId) &&
        submission?.reviewer_role === "team_manager"
      );
    });

    // Sort newest submissions first.
    items.sort((a, b) => {
      const dateA = new Date(
        a.submission?.submitted_at || a.updated_at || 0
      ).getTime();

      const dateB = new Date(
        b.submission?.submitted_at || b.updated_at || 0
      ).getTime();

      return dateB - dateA;
    });

    // Calculate statistics from the filtered submissions.
    const stats = {
      pending: items.filter(
        (task) => task.status === "review"
      ).length,

      approved: items.filter(
        (task) => task.status === "completed"
      ).length,

      changesRequested: items.filter(
        (task) => task.status === "changes_requested"
      ).length,

      total: items.length,
    };

    return {
      items,
      total: items.length,
      stats,
    };
  },

  getReviewById: async (taskId) => {
    return taskService.getTaskById(taskId);
  },
};

export default managerReviewService;
