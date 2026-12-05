
import api from "./api";

export const taskService = {
  // -----------------------------------------------
  // Get Tasks
  // -----------------------------------------------

  getTasks: async (params = {}) => {
    const response = await api.get("/tasks", {
      params: {
        skip: params.skip ?? 0,
        limit: params.limit ?? 20,
        project_id: params.project_id || undefined,
        team_id: params.team_id || undefined,
        status: params.status || undefined,
      },
    });

    return response.data;
  },

  // -----------------------------------------------
  // Get Single Task
  // -----------------------------------------------

  getTaskById: async (taskId) => {
    const response = await api.get(`/tasks/${taskId}`);

    return response.data;
  },

  // -----------------------------------------------
  // Create Task
  // -----------------------------------------------

  createTask: async (taskData) => {
    const response = await api.post("/tasks", taskData);

    return response.data;
  },

  // -----------------------------------------------
  // Update Task Details
  // -----------------------------------------------

  updateTask: async (taskId, taskData) => {
    const response = await api.put(
      `/tasks/${taskId}`,
      taskData
    );

    return response.data;
  },

  // -----------------------------------------------
  // Assign Members
  // -----------------------------------------------

  assignTaskMembers: async (taskId, memberIds) => {
    const response = await api.patch(
      `/tasks/${taskId}/assign`,
      {
        assigned_member_ids: memberIds,
      }
    );

    return response.data;
  },

  // -----------------------------------------------
  // Update Progress
  // -----------------------------------------------

  updateTaskProgress: async (taskId, progress) => {
    const response = await api.patch(
      `/tasks/${taskId}/progress`,
      {
        progress,
      }
    );

    return response.data;
  },

  // -----------------------------------------------
  // Submit Task
  // -----------------------------------------------

  submitTask: async (taskId, submissionData) => {
    const response = await api.post(
      `/tasks/${taskId}/submit`,
      {
        submission_note: submissionData.submission_note,
        attachment_urls: submissionData.attachment_urls || [],
      }
    );

    return response.data;
  },

  // -----------------------------------------------
  // Review Task
  // -----------------------------------------------

  reviewTask: async (taskId, reviewData) => {
    const response = await api.patch(
      `/tasks/${taskId}/review`,
      {
        decision: reviewData.decision,
        review_note: reviewData.review_note || null,
      }
    );

    return response.data;
  },

  // -----------------------------------------------
  // Delete Task
  // -----------------------------------------------

  deleteTask: async (taskId) => {
    const response = await api.delete(
      `/tasks/${taskId}`
    );

    return response.data;
  },
};

export default taskService;
