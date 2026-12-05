
import api from "./api";

export const notificationService = {
  // Get paginated notifications
  async getNotifications({
    skip = 0,
    limit = 20,
    unread_only = false,
  } = {}) {
    const response = await api.get("/notifications/", {
      params: {
        skip,
        limit,
        unread_only,
      },
    });

    return response.data;
  },

  // Get unread notification count
  async getUnreadCount() {
    const response = await api.get("/notifications/unread-count");
    return response.data;
  },

  // Mark a notification as read
  async markAsRead(notificationId) {
    const response = await api.patch(
      `/notifications/${notificationId}/read`
    );

    return response.data;
  },

  // Mark all notifications as read
  async markAllAsRead() {
    const response = await api.patch("/notifications/read-all");
    return response.data;
  },

  // Delete notification
  async deleteNotification(notificationId) {
    const response = await api.delete(
      `/notifications/${notificationId}`
    );

    return response.data;
  },

  // Create notification
  async createNotification({
    recipient_id,
    title,
    message,
    notification_type,
    project_id,
    task_id,
  }) {
    const response = await api.post("/notifications/", null, {
      params: {
        recipient_id,
        title,
        message,
        notification_type,
        ...(project_id ? { project_id } : {}),
        ...(task_id ? { task_id } : {}),
      },
    });

    return response.data;
  },
};

export default notificationService;
