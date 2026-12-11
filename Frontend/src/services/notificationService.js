
import api from "./api";

const notificationService = {
  // Notifications received by the logged-in user
  getNotifications: async ({
    skip = 0,
    limit = 20,
    unread_only = false,
  } = {}) => {
    const response = await api.get("/notifications/", {
      params: { skip, limit, unread_only },
    });

    return response.data;
  },

  getUnreadCount: async () => {
    const response = await api.get("/notifications/unread-count");
    return response.data;
  },

  markAsRead: async (notificationId) => {
    const response = await api.patch(
      `/notifications/${notificationId}/read`
    );
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await api.patch("/notifications/read-all");
    return response.data;
  },

  deleteNotification: async (notificationId) => {
    const response = await api.delete(
      `/notifications/${notificationId}`
    );
    return response.data;
  },

  // Admin: send one notification to one recipient
  createNotification: async ({
    recipient_id,
    title,
    message,
    notification_type = "announcement",
    project_id,
    task_id,
  }) => {
    const response = await api.post(
      "/notifications/",
      null,
      {
        params: {
          recipient_id,
          title,
          message,
          notification_type,
          ...(project_id && { project_id }),
          ...(task_id && { task_id }),
        },
      }
    );

    return response.data;
  },

  // Admin: send to multiple selected recipients
  // Uses the existing single-recipient backend endpoint.
  sendToRecipients: async ({
    recipients = [],
    title,
    message,
    notification_type = "announcement",
  }) => {
    if (!recipients.length) {
      throw new Error("Select at least one recipient.");
    }

    const results = [];

    // Process in batches to avoid sending too many requests at once.
    const batchSize = 10;

    for (let index = 0; index < recipients.length; index += batchSize) {
      const batch = recipients.slice(index, index + batchSize);

      const batchResults = await Promise.allSettled(
        batch.map((recipient) =>
          notificationService.createNotification({
            recipient_id: recipient.id,
            title,
            message,
            notification_type,
          })
        )
      );

      results.push(...batchResults);
    }

    const successful = results
      .filter((result) => result.status === "fulfilled")
      .map((result) => result.value);

    const failed = results.filter(
      (result) => result.status === "rejected"
    );

    return {
      items: successful,
      recipient_count: successful.length,
      failed_count: failed.length,
      message:
        failed.length === 0
          ? "Notifications sent successfully."
          : `${successful.length} sent, ${failed.length} failed.`,
    };
  },
};

export default notificationService;
