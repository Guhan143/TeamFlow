
import api from "./api";

export const activityService = {
  async getProjectActivities(projectId, limit = 50) {
    const response = await api.get(
      `/activities/project/${projectId}`,
      { params: { limit } }
    );

    return response.data;
  },

  async getTaskActivities(taskId) {
    const response = await api.get(
      `/activities/task/${taskId}`
    );

    return response.data;
  },
};

export default activityService;
