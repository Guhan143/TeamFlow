
import taskService from "../../services/taskService";

const managerTaskService = {
  // ===============================================
  // GET TASKS
  // ===============================================

  getTasks: async (params = {}) => {
    return taskService.getTasks({
      skip: params.skip ?? 0,
      limit: params.limit ?? 10,
      project_id: params.project_id || undefined,
      team_id: params.team_id || undefined,
      status: params.status || undefined,
    });
  },

  // ===============================================
  // GET TASK DETAILS
  // ===============================================

  getTaskById: async (taskId) => {
    return taskService.getTaskById(taskId);
  },

  // ===============================================
  // CREATE TASK
  // ===============================================

  createTask: async (taskData) => {
    return taskService.createTask(taskData);
  },

  // ===============================================
  // UPDATE TASK
  // ===============================================

  updateTask: async (taskId, taskData) => {
    return taskService.updateTask(taskId, taskData);
  },

  // ===============================================
  // ASSIGN MEMBERS
  // ===============================================

  assignTaskMembers: async (taskId, memberIds) => {
    return taskService.assignTaskMembers(taskId, memberIds);
  },

  // ===============================================
  // UPDATE PROGRESS
  // ===============================================

  updateTaskProgress: async (taskId, progress) => {
    return taskService.updateTaskProgress(taskId, progress);
  },

  // ===============================================
  // REVIEW TASK
  // ===============================================

  reviewTask: async (taskId, reviewData) => {
    return taskService.reviewTask(taskId, reviewData);
  },

  // ===============================================
  // TASK COMMENTS
  // ===============================================

  addTaskComment: async (taskId, message) => {
    return taskService.addTaskComment(taskId, message);
  },

  getTaskComments: async (taskId) => {
    return taskService.getTaskComments(taskId);
  },

  // ===============================================
  // DELETE TASK
  // ===============================================

  deleteTask: async (taskId) => {
    return taskService.deleteTask(taskId);
  },
};

export default managerTaskService;
