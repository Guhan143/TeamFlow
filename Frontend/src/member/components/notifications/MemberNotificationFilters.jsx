
import { Filter, Bell, CheckCheck } from "lucide-react";

import FilterBar from "../../../components/ui/FilterBar";
import Button from "../../../components/ui/Button";

const filters = [
  {
    key: "read_status",
    label: "Read Status",
    placeholder: "All Notifications",
    options: [
      { label: "Unread", value: "unread" },
      { label: "Read", value: "read" },
    ],
  },
  {
    key: "notification_type",
    label: "Notification Type",
    placeholder: "All Types",
    options: [
      { label: "Task", value: "task" },
      { label: "Project", value: "project" },
      { label: "Team", value: "team" },
      { label: "System", value: "system" },
    ],
  },
];

export default function MemberNotificationFilters({
  values,
  onChange,
  onReset,
  onMarkAllAsRead,
  unreadCount = 0,
  markingAll = false,
}) {
  return (
    <div className="space-y-3">
      <FilterBar
        filters={filters}
        values={values}
        onChange={onChange}
        onReset={onReset}
        searchPlaceholder="Search notifications..."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[var(--tf-muted)]">
          <Filter size={15} />
          <span>
            Showing notifications based on your selected filters.
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onMarkAllAsRead}
          disabled={unreadCount === 0 || markingAll}
          loading={markingAll}
        >
          <CheckCheck size={15} />
          Mark all as read
        </Button>
      </div>
    </div>
  );
}
