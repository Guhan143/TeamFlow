
import {
  Bell,
  Send,
  Users,
  Megaphone,
} from "lucide-react";

import KpiCard from "../../../components/ui/KpiCard";

export default function ManagerNotificationStats({
  totalSent = 0,
  totalRecipients = 0,
  announcements = 0,
  loading = false,
}) {
  const stats = [
    {
      title: "Notifications Sent",
      value: totalSent,
      description: "Total sent notifications",
      icon: Send,
      iconColor: "primary",
    },
    {
      title: "Recipients Reached",
      value: totalRecipients,
      description: "Unique recipients in this page",
      icon: Users,
      iconColor: "success",
    },
    {
      title: "Announcements",
      value: announcements,
      description: "Announcement notifications",
      icon: Megaphone,
      iconColor: "warning",
    },
    {
      title: "Notification Activity",
      value: totalSent > 0 ? "Active" : "—",
      description: "Manager communication",
      icon: Bell,
      iconColor: "primary",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <KpiCard
          key={stat.title}
          {...stat}
          value={loading ? "—" : stat.value}
        />
      ))}
    </div>
  );
}
