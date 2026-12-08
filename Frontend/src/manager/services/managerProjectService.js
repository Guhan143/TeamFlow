
import projectService from "../../services/projectService";

const managerProjectService = {
  getProjects: (params = {}) => {
    return projectService.getProjects(params);
  },

  getProjectById: (projectId) => {
    return projectService.getProjectById(projectId);
  },

  updateProjectStatus: (projectId, status) => {
    return projectService.updateProjectStatus(projectId, status);
  },

  updateProjectProgress: (projectId, progress) => {
    return projectService.updateProjectProgress(projectId, progress);
  },

  updateProjectTeams: (projectId, teamIds) => {
    return projectService.updateProjectTeams(projectId, teamIds);
  },

  getSkillMatching: (projectId) => {
    return projectService.getSkillMatching(projectId);
  },

  getSkillGaps: (projectId) => {
    return projectService.getSkillGaps(projectId);
  },
};

export default managerProjectService;
