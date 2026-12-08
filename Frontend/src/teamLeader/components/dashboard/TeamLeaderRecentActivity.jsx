
import { Activity, ArrowUpRight } from "lucide-react";

import Card from "../../../components/ui/Card";
import EmptyState from "../../../components/ui/EmptyState";
import SectionHeader from "../../../components/ui/SectionHeader";

const formatDate = (value) => {
  if (!value) return "Date not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date not available";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export default function TeamLeaderRecentActivity({
  activities = [],
}) {
  return (
    <Card>
      <SectionHeader
        title="Recent Team Activity"
        description="Latest updates from your team's projects."
        icon={Activity}
      />

      {activities.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No recent activity"
          description="Team updates will appear here when activities are recorded."
        />
      ) : (
        <div className="space-y-5 py-2">
          {activities.map((activity, index) => {
            const activityId =
              activity?.id ||
              activity?._id ||
              `${activity?.created_at || "activity"}-${index}`;

            const activityText =
              activity?.message ||
              activity?.action ||
              "A team activity was recorded";

            return (
              <div key={activityId} className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
                  <Activity size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-6 text-[var(--tf-text)]">
                    {activityText}
                  </p>

                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    {formatDate(activity?.created_at)}
                  </p>
                </div>

                <ArrowUpRight
                  size={16}
                  className="mt-1 shrink-0 text-[var(--tf-muted)]"
                />
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
