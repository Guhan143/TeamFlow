
import api from "./api";

const commentService = {
  async createComment(payload) {
    const response = await api.post("/comments/", payload);
    return response.data;
  },

  async getProjectComments(projectId) {
    const response = await api.get(
      `/comments/project/${projectId}`
    );
    return response.data;
  },

  async updateComment(commentId, content) {
    const response = await api.put(
      `/comments/${commentId}`,
      { content }
    );
    return response.data;
  },

  async deleteComment(commentId) {
    const response = await api.delete(
      `/comments/${commentId}`
    );
    return response.data;
  },
};

export default commentService;
