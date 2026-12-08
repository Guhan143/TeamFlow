
import api from "../../services/api";

const BASE_URL = "/notifications";

const teamLeaderNotificationService = {
  // Team Leader's assigned teams, members, projects and tasks.
  getComposerData: async () => {
    const response = await api.get(
      `${BASE_URL}/team-leader/recipients`
    );
    return response.data;
  },

  // Received notifications.
  getReceived: async ({
    skip = 0,
    limit = 10,
    unread_only = false,
  } = {}) => {
    const response = await api.get(`${BASE_URL}/`, {
      params: { skip, limit, unread_only },
    });

    return response.data;
  },

  // Messages sent by this Team Leader.
  getSent: async ({ skip = 0, limit = 10 } = {}) => {
    const response = await api.get(
      `${BASE_URL}/team-leader/sent`,
      { params: { skip, limit } }
    );

    return response.data;
  },

  // Send a message to validated recipients.
  send: async (payload) => {
    const response = await api.post(
      `${BASE_URL}/team-leader/send`,
      payload
    );

    return response.data;
  },

  getUnreadCount: async () => {
    const response = await api.get(
      `${BASE_URL}/unread-count`
    );
    return response.data;
  },

  markAsRead: async (id) => {
    const response = await api.patch(
      `${BASE_URL}/${id}/read`
    );
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await api.patch(
      `${BASE_URL}/read-all`
    );
    return response.data;
  },

  deleteReceived: async (id) => {
    const response = await api.delete(
      `${BASE_URL}/${id}`
    );
    return response.data;
  },

  deleteSent: async (id) => {
    const response = await api.delete(
      `${BASE_URL}/team-leader/sent/${id}`
    );
    return response.data;
  },
};

export default teamLeaderNotificationService;
