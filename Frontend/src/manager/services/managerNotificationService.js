
import api from "../../services/api";

const BASE_URL = "/notifications";

const managerNotificationService = {
  // Send notification to selected recipients.
  async sendNotification(data) {
    const response = await api.post(
      `${BASE_URL}/manager/send`,
      {
        recipient_ids: data.recipient_ids,
        title: data.title,
        message: data.message,
        notification_type: data.notification_type || "announcement",
        ...(data.project_id ? { project_id: data.project_id } : {}),
        ...(data.task_id ? { task_id: data.task_id } : {}),
      }
    );

    return response.data;
  },

  // Get Manager's sent notification history.
  async getSentNotifications({
    skip = 0,
    limit = 20,
  } = {}) {
    const response = await api.get(
      `${BASE_URL}/manager/sent`,
      {
        params: { skip, limit },
      }
    );

    return response.data;
  },

  // Delete a notification sent by this Manager.
  async deleteSentNotification(notificationId) {
    const response = await api.delete(
      `${BASE_URL}/manager/sent/${notificationId}`
    );

    return response.data;
  },

  // Get notifications received by the Manager.
  async getNotifications({
    skip = 0,
    limit = 20,
    unread_only = false,
  } = {}) {
    const response = await api.get(`${BASE_URL}/`, {
      params: { skip, limit, unread_only },
    });

    return response.data;
  },

  // Get Manager's unread notification count.
  async getUnreadCount() {
    const response = await api.get(
      `${BASE_URL}/unread-count`
    );

    return response.data;
  },

  // Mark one received notification as read.
  async markAsRead(notificationId) {
    const response = await api.patch(
      `${BASE_URL}/${notificationId}/read`
    );

    return response.data;
  },

  // Mark all received notifications as read.
  async markAllAsRead() {
    const response = await api.patch(
      `${BASE_URL}/read-all`
    );

    return response.data;
  },

  // Delete one received notification.
  async deleteNotification(notificationId) {
    const response = await api.delete(
      `${BASE_URL}/${notificationId}`
    );

    return response.data;
  },
};

export default managerNotificationService;
