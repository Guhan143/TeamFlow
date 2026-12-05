
import api from "./api";

export const analyticsService = {
  async getOverview() {
    const response = await api.get("/analytics/overview");
    return response.data;
  },

  async getTasks() {
    const response = await api.get("/analytics/tasks");
    return response.data;
  },

  async getProjects() {
    const response = await api.get("/analytics/projects");
    return response.data;
  },

  async getTeams() {
    const response = await api.get("/analytics/teams");
    return response.data;
  },

  async getMembers() {
    const response = await api.get("/analytics/members");
    return response.data;
  },

  async getWorkload() {
    const response = await api.get("/analytics/workload");
    return response.data;
  },

  async getTrends({ period = "daily", days = 7 } = {}) {
    const response = await api.get("/analytics/trends", {
      params: { period, days },
    });

    return response.data;
  },
};

export default analyticsService;
