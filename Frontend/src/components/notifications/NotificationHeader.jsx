
import { Bell, CheckCheck, RefreshCw } from "lucide-react";

import PageHeader from "../common/PageHeader";
import Button from "../ui/Button";

export default function NotificationHeader({
  unreadCount = 0,
  onMarkAllRead,
  onRefresh,
  loading = false,
  markingAll = false,
}) {
  return (
    <PageHeader
      title="Notifications"
      description="Stay updated with your tasks, projects and team activities."
      icon={Bell}
      actions={
        <>
          <Button
            variant="outline"
            onClick={onRefresh}
            disabled={loading || markingAll}
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </Button>

          <Button
            variant="primary"
            onClick={onMarkAllRead}
            disabled={unreadCount === 0 || markingAll || loading}
            loading={markingAll}
          >
            <CheckCheck size={16} />
            Mark all as read
          </Button>
        </>
      }
    />
  );
}
