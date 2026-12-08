
import taskService from "../../services/taskService";

const memberTaskService = {
  // Fetch tasks assigned to the authenticated member.
  // Member access is filtered and enforced by the backend.
  getTasks: async (params = {}) => {
    return taskService.getTasks({
      skip: params.skip ?? 0,
      limit: params.limit ?? 10,
      project_id: params.project_id || undefined,
      team_id: params.team_id || undefined,
      status: params.status || undefined,
    });
  },

  // Get complete information for one assigned task.
  getTaskById: async (taskId) => {
    return taskService.getTaskById(taskId);
  },

  // Save task progress (0–99).
  updateProgress: async (taskId, progress) => {
    return taskService.updateTaskProgress(taskId, progress);
  },

  // Submit completed work for Team Leader review.
  submitTask: async (taskId, submissionData) => {
    return taskService.submitTask(taskId, {
      submission_note: submissionData.submission_note,
      attachment_urls: submissionData.attachment_urls || [],
    });
  },

  // Fetch discussion messages.
  getComments: async (taskId) => {
    return taskService.getTaskComments(taskId);
  },

  // Add a discussion message.
  addComment: async (taskId, message) => {
    return taskService.addTaskComment(taskId, message);
  },
};

export default memberTaskService;
