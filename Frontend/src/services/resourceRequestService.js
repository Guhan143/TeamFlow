
import api from "./api";

const resourceRequestService = {
  // Get resource requests with pagination
  async getResourceRequests(params = {}) {
    const response = await api.get("/resource-requests", {
      params: {
        skip: params.skip ?? 0,
        limit: params.limit ?? 20,
      },
    });

    return response.data;
  },

  // Create a resource request (Team Leader)
  async createResourceRequest(payload) {
    const response = await api.post(
      "/resource-requests",
      {
        project_id: payload.project_id,
        skill_ids: payload.skill_ids,
        requested_members: payload.requested_members,
        reason: payload.reason,
      }
    );

    return response.data;
  },

  // Approve or reject a resource request
  async reviewResourceRequest(requestId, payload) {
    const response = await api.patch(
      `/resource-requests/${requestId}/review`,
      {
        status: payload.status,
        review_note: payload.review_note || null,
      }
    );

    return response.data;
  },
};

export default resourceRequestService;
