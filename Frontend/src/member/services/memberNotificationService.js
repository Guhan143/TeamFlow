
import notificationService from "../../services/notificationService";

const memberNotificationService = {
  getNotifications(params = {}) {
    return notificationService.getNotifications(params);
  },

  getUnreadCount() {
    return notificationService.getUnreadCount();
  },

  markAsRead(notificationId) {
    return notificationService.markAsRead(notificationId);
  },

  markAllAsRead() {
    return notificationService.markAllAsRead();
  },

  deleteNotification(notificationId) {
    return notificationService.deleteNotification(notificationId);
  },
};

export default memberNotificationService;
