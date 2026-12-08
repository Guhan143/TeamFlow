
import projectService from "../../services/projectService";

const memberProjectService = {
  // -----------------------------------------
  // GET MEMBER PROJECTS
  // -----------------------------------------

  getProjects: (params = {}) => {
    return projectService.getProjects({
      status: params.status,
      priority: params.priority,
      skip: params.skip ?? 0,
      limit: params.limit ?? 10,
    });
  },

  // -----------------------------------------
  // GET PROJECT DETAILS
  // -----------------------------------------

  getProjectById: (projectId) => {
    return projectService.getProjectById(projectId);
  },

  // -----------------------------------------
  // UPDATE PROJECT WORK
  // -----------------------------------------

  updateProjectWork: (projectId, workData) => {
    return projectService.updateProjectWork(
      projectId,
      workData
    );
  },

  // -----------------------------------------
  // SUBMIT PROJECT COMPLETION
  // -----------------------------------------

  submitProjectCompletion: (projectId, completionData) => {
    return projectService.submitProjectCompletion(
      projectId,
      completionData
    );
  },
};

export default memberProjectService;
