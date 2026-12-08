import {
  Bell,
  Mail,
  MailOpen,
  Send,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function TLNotificationStats({
  total = 0,
  unread = 0,
  read = 0,
  sent = 0,
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Total Notifications"
        value={total}
        icon={Bell}
        iconColor="primary"
      />

      <KpiCard
        title="Unread"
        value={unread}
        icon={Mail}
        iconColor="warning"
      />

      <KpiCard
        title="Read"
        value={read}
        icon={MailOpen}
        iconColor="success"
      />

      <KpiCard
        title="Sent Messages"
        value={sent}
        icon={Send}
        iconColor="primary"
      />
    </div>
  );
}