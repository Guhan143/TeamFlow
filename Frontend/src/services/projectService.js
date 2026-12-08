
import api from "./api";

const projectService = {
  // -----------------------------------------
  // GET PROJECTS WITH FILTERS AND PAGINATION
  // -----------------------------------------
  getProjects: async (params = {}) => {
    const response = await api.get("/projects/", {
      params: {
        status: params.status || undefined,
        priority: params.priority || undefined,
        team_id: params.team_id || undefined,
        assignment_status: params.assignment_status || undefined,
        skip: params.skip ?? 0,
        limit: params.limit ?? 10,
      },
    });

    return response.data;
  },

  // -----------------------------------------
  // GET ONE PROJECT
  // -----------------------------------------
  getProjectById: async (projectId) => {
    const response = await api.get(`/projects/${projectId}`);
    return response.data;
  },

  // -----------------------------------------
  // CREATE PROJECT
  // -----------------------------------------
  createProject: async (projectData) => {
    const response = await api.post("/projects/", projectData);
    return response.data;
  },

  // -----------------------------------------
  // UPDATE PROJECT DETAILS
  // -----------------------------------------
  updateProject: async (projectId, projectData) => {
    const response = await api.put(
      `/projects/${projectId}`,
      projectData
    );

    return response.data;
  },

  // -----------------------------------------
  // UPDATE PROJECT STATUS
  // -----------------------------------------
  updateProjectStatus: async (projectId, status) => {
    const response = await api.patch(
      `/projects/${projectId}/status`,
      { status }
    );

    return response.data;
  },

  // -----------------------------------------
  // UPDATE PROJECT PROGRESS
  // -----------------------------------------
  updateProjectProgress: async (projectId, progress) => {
    const response = await api.patch(
      `/projects/${projectId}/progress`,
      { progress }
    );

    return response.data;
  },

  // -----------------------------------------
  // UPDATE ASSIGNED TEAMS
  // -----------------------------------------
  updateProjectTeams: async (projectId, teamIds) => {
    const response = await api.put(
      `/projects/${projectId}/teams`,
      { team_ids: teamIds }
    );

    return response.data;
  },

  // -----------------------------------------
  // MEMBER: UPDATE PROJECT WORK
  // -----------------------------------------
  updateProjectWork: async (projectId, workData) => {
    const response = await api.patch(
      `/projects/${projectId}/work`,
      {
        progress: workData.progress,
        work_description: workData.work_description,
      }
    );

    return response.data;
  },

  // -----------------------------------------
  // MEMBER: SUBMIT PROJECT COMPLETION
  // -----------------------------------------
  submitProjectCompletion: async (projectId, completionData) => {
    const response = await api.post(
      `/projects/${projectId}/completion/submit`,
      {
        completion_notes: completionData.completion_notes,
        evidence_links: completionData.evidence_links || [],
      }
    );

    return response.data;
  },
  // -----------------------------------------
  // TEAM LEADER: REVIEW PROJECT COMPLETION
  // -----------------------------------------
  reviewProjectCompletionByTeamLeader: async (
    projectId,
    reviewData
  ) => {
    const response = await api.post(
      `/projects/${projectId}/completion/team-leader-review`,
      {
        decision: reviewData.decision,
        comments: reviewData.comments || null,
      }
    );

    return response.data;
  },
  // -----------------------------------------
  // GET PROJECT SKILL MATCHING
  // -----------------------------------------
  getSkillMatching: async (projectId) => {
    const response = await api.get(
      `/projects/${projectId}/skill-matching`
    );

    return response.data;
  },

  // -----------------------------------------
  // GET PROJECT SKILL GAPS
  // -----------------------------------------
  getSkillGaps: async (projectId) => {
    const response = await api.get(
      `/projects/${projectId}/skill-gaps`
    );

    return response.data;
  },

  // -----------------------------------------
  // DELETE PROJECT
  // -----------------------------------------
  deleteProject: async (projectId) => {
    const response = await api.delete(`/projects/${projectId}`);
    return response.data;
  },
};

export default projectService;
