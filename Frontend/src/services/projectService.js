
import api from "./api";

export const projectService = {
  // Get projects with filters and pagination
  getProjects: async (params = {}) => {
    const response = await api.get("/projects/", {
      params: {
        status: params.status || undefined,
        priority: params.priority || undefined,
        team_id: params.team_id || undefined,
        skip: params.skip ?? 0,
        limit: params.limit ?? 10,
      },
    });

    return response.data;
  },

  // Get one project
  getProjectById: async (projectId) => {
    const response = await api.get(`/projects/${projectId}`);
    return response.data;
  },

  // Create project
  createProject: async (projectData) => {
    const response = await api.post("/projects/", projectData);
    return response.data;
  },

  // Update project details
  updateProject: async (projectId, projectData) => {
    const response = await api.put(
      `/projects/${projectId}`,
      projectData
    );

    return response.data;
  },

  // Update project status
  updateProjectStatus: async (projectId, status) => {
    const response = await api.patch(
      `/projects/${projectId}/status`,
      { status }
    );

    return response.data;
  },

  // Update project progress
  updateProjectProgress: async (projectId, progress) => {
    const response = await api.patch(
      `/projects/${projectId}/progress`,
      { progress }
    );

    return response.data;
  },

  // Update assigned teams
  updateProjectTeams: async (projectId, teamIds) => {
    const response = await api.put(
      `/projects/${projectId}/teams`,
      { team_ids: teamIds }
    );

    return response.data;
  },

  // Delete project
  deleteProject: async (projectId) => {
    const response = await api.delete(`/projects/${projectId}`);
    return response.data;
  },

  // Get project skill matching
  getSkillMatching: async (projectId) => {
    const response = await api.get(
      `/projects/${projectId}/skill-matching`
    );

    return response.data;
  },

  // Get project skill gaps
  getSkillGaps: async (projectId) => {
    const response = await api.get(
      `/projects/${projectId}/skill-gaps`
    );

    return response.data;
  },
};

export default projectService;
