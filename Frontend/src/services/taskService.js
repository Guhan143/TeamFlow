
import api from "./api";

export const taskService = {
  // ===============================================
  // GET TASKS
  // ===============================================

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

  // ===============================================
  // GET SINGLE TASK
  // ===============================================

  getTaskById: async (taskId) => {
    const response = await api.get(`/tasks/${taskId}`);

    return response.data;
  },

  // ===============================================
  // CREATE TASK
  // ===============================================

  createTask: async (taskData) => {
    const response = await api.post("/tasks", taskData);

    return response.data;
  },

  // ===============================================
  // UPDATE TASK DETAILS
  // ===============================================

  updateTask: async (taskId, taskData) => {
    const response = await api.put(
      `/tasks/${taskId}`,
      taskData
    );

    return response.data;
  },

  // ===============================================
  // ASSIGN MEMBERS
  // ===============================================

  assignTaskMembers: async (taskId, memberIds) => {
    const response = await api.patch(
      `/tasks/${taskId}/assign`,
      {
        assigned_member_ids: memberIds,
      }
    );

    return response.data;
  },

  // ===============================================
  // UPDATE TASK PROGRESS
  // ===============================================

  updateTaskProgress: async (taskId, progress) => {
    const response = await api.patch(
      `/tasks/${taskId}/progress`,
      {
        progress,
      }
    );

    return response.data;
  },

  // ===============================================
  // SUBMIT TASK
  // ===============================================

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

  // ===============================================
  // REVIEW TASK
  // ===============================================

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

  // ===============================================
  // ADD TASK COMMENT
  // ===============================================

  addTaskComment: async (taskId, message) => {
    const response = await api.post(
      `/tasks/${taskId}/comments`,
      {
        message,
      }
    );

    return response.data;
  },

  // ===============================================
  // GET TASK COMMENTS
  // ===============================================

  getTaskComments: async (taskId) => {
    const response = await api.get(
      `/tasks/${taskId}/comments`
    );

    return response.data;
  },

  // ===============================================
  // DELETE TASK
  // ===============================================

  deleteTask: async (taskId) => {
    const response = await api.delete(
      `/tasks/${taskId}`
    );

    return response.data;
  },
};

export default taskService;
