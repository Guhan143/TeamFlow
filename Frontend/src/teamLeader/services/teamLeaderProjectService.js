import projectService from "../../services/projectService";

const teamLeaderProjectService = {
  getProjects: (params = {}) => {
    return projectService.getProjects(params);
  },

  getProjectById: (projectId) => {
    return projectService.getProjectById(projectId);
  },
};

export default teamLeaderProjectService;