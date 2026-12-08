
import api from "./api";

const TASK_URL = "/tasks";
const PAGE_SIZE = 100;

const getItems = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const hasSubmission = (task) =>
  Boolean(
    task?.submission ||
    (Array.isArray(task?.submission_history) &&
      task.submission_history.length > 0) ||
    ["review", "completed", "changes_requested"].includes(
      task?.status,
    ),
  );

const submissionService = {
  /**
   * Get one page of tasks.
   * The backend applies the logged-in user's access scope.
   */
  getTasks: async (params = {}) => {
    const response = await api.get(TASK_URL, {
      params: {
        skip: params.skip ?? 0,
        limit: params.limit ?? PAGE_SIZE,
        ...(params.project_id
          ? { project_id: params.project_id }
          : {}),
        ...(params.team_id ? { team_id: params.team_id } : {}),
        ...(params.status ? { status: params.status } : {}),
      },
    });

    return response.data;
  },

  getTaskById: async (taskId) => {
    if (!taskId) {
      throw new Error("Task ID is required.");
    }

    const response = await api.get(`${TASK_URL}/${taskId}`);
    return response.data;
  },

  /**
   * Load all accessible tasks that have a submission, then load
   * their enriched detail records. Detail responses contain names
   * and submission history needed by the submission screens.
   */
  getSubmissionRecords: async () => {
    const taskRecords = [];
    let skip = 0;
    let total = 0;

    do {
      const response = await submissionService.getTasks({
        skip,
        limit: PAGE_SIZE,
      });

      const items = getItems(response);
      taskRecords.push(...items);

      total = Number(response?.total ?? taskRecords.length);
      skip += items.length;

      if (items.length === 0) break;
    } while (skip < total);

    const submittedTasks = taskRecords.filter(hasSubmission);

    const detailedRecords = [];

    // Load in small batches to avoid flooding the API.
    for (let index = 0; index < submittedTasks.length; index += 10) {
      const batch = submittedTasks.slice(index, index + 10);

      const results = await Promise.all(
        batch.map(async (task) => {
          const taskId = task.id ?? task._id;

          try {
            return await submissionService.getTaskById(taskId);
          } catch (error) {
            // Keep the list record available if a detail request fails.
            console.error(
              `Unable to load submission details for task ${taskId}`,
              error,
            );
            return task;
          }
        }),
      );

      detailedRecords.push(...results);
    }

    return {
      items: detailedRecords,
      total: detailedRecords.length,
    };
  },

  submitTask: async (taskId, payload) => {
    const response = await api.post(
      `${TASK_URL}/${taskId}/submit`,
      {
        submission_note: payload.submission_note,
        attachment_urls: payload.attachment_urls ?? [],
      },
    );

    return response.data;
  },

  reviewTask: async (taskId, payload) => {
    const response = await api.patch(
      `${TASK_URL}/${taskId}/review`,
      {
        decision: payload.decision,
        review_note: payload.review_note ?? "",
      },
    );

    return response.data;
  },

  adminReviewTask: async (taskId, payload) => {
    const response = await api.patch(
      `${TASK_URL}/${taskId}/admin-review`,
      {
        decision: payload.decision,
        admin_note: payload.admin_note,
      },
    );

    return response.data;
  },
};

export default submissionService;
