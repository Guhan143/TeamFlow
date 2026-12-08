
import api from "../../services/api";

const TASK_URL = "/tasks";

const teamLeaderTaskService = {
  getTasks: async (params = {}) => {
    const response = await api.get(TASK_URL, {
      params: {
        skip: params.skip ?? 0,
        limit: params.limit ?? 100,
        ...(params.project_id ? { project_id: params.project_id } : {}),
        ...(params.team_id ? { team_id: params.team_id } : {}),
        ...(params.status ? { status: params.status } : {}),
      },
    });
    return response.data;
  },

  getTaskById: async (taskId) => {
    const response = await api.get(`${TASK_URL}/${taskId}`);
    return response.data;
  },

  createTask: async (payload) => {
    const response = await api.post(TASK_URL, payload);
    return response.data;
  },

  updateTask: async (taskId, payload) => {
    const response = await api.put(`${TASK_URL}/${taskId}`, payload);
    return response.data;
  },

  assignTaskMembers: async (taskId, assignedMemberIds) => {
    const response = await api.patch(`${TASK_URL}/${taskId}/assign`, {
      assigned_member_ids: assignedMemberIds,
    });
    return response.data;
  },

  updateTaskProgress: async (taskId, progress) => {
    const response = await api.patch(`${TASK_URL}/${taskId}/progress`, {
      progress,
    });
    return response.data;
  },

  submitTask: async (taskId, payload) => {
    const response = await api.post(`${TASK_URL}/${taskId}/submit`, payload);
    return response.data;
  },

  reviewTask: async (taskId, payload) => {
    const response = await api.patch(`${TASK_URL}/${taskId}/review`, payload);
    return response.data;
  },

  getTaskComments: async (taskId) => {
    const response = await api.get(`${TASK_URL}/${taskId}/comments`);
    return response.data;
  },

  addTaskComment: async (taskId, message) => {
    const response = await api.post(`${TASK_URL}/${taskId}/comments`, {
      message,
    });
    return response.data;
  },

  deleteTask: async (taskId) => {
    const response = await api.delete(`${TASK_URL}/${taskId}`);
    return response.data;
  },
};

export default teamLeaderTaskService;
