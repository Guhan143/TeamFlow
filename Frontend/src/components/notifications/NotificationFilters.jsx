
import { Bell, Inbox, Filter } from "lucide-react";

import Card from "../ui/Card";

export default function NotificationFilters({
  filter,
  onFilterChange,
  total = 0,
  unreadCount = 0,
}) {
  const filters = [
    {
      value: "all",
      label: "All Notifications",
      icon: Inbox,
      count: total,
    },
    {
      value: "unread",
      label: "Unread",
      icon: Bell,
      count: unreadCount,
    },
  ];

  return (
    <Card padding="md">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Filter size={17} className="text-[var(--tf-muted)]" />

          <span className="text-sm font-semibold text-[var(--tf-text)]">
            Filter Notifications
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {filters.map((item) => {
            const Icon = item.icon;
            const active = filter === item.value;

            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onFilterChange(item.value)}
                aria-pressed={active}
                className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition"
                style={{
                  backgroundColor: active
                    ? "var(--tf-primary)"
                    : "var(--tf-surface)",
                  color: active ? "#FFFFFF" : "var(--tf-muted)",
                  borderColor: active
                    ? "var(--tf-primary)"
                    : "var(--tf-border)",
                }}
              >
                <Icon size={14} />

                {item.label}

                <span
                  className="rounded-md px-1.5 py-0.5 text-[10px]"
                  style={{
                    backgroundColor: active
                      ? "rgba(255,255,255,0.2)"
                      : "var(--tf-surface-secondary)",
                    color: active ? "#FFFFFF" : "var(--tf-muted)",
                  }}
                >
                  {Number(item.count).toLocaleString("en-IN")}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
