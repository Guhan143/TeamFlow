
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
  }).format(date);
};

const getInitials = (value) => {
  if (!value) return "TF";

  return String(value)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
};

export default function ManagerRecentActivity({
  activities = [],
}) {
  const getActivityText = (activity) =>
    activity?.description ||
    activity?.message ||
    activity?.action ||
    activity?.title ||
    "An activity was recorded";

  const getActivityUser = (activity) =>
    activity?.user_name ||
    activity?.performed_by ||
    activity?.actor_name ||
    activity?.user?.name ||
    "TeamFlow User";

  const getActivityDate = (activity) =>
    activity?.created_at ||
    activity?.timestamp ||
    activity?.date ||
    activity?.updated_at;

  return (
    <Card>
      <SectionHeader
        title="Recent Activity"
        description="Latest updates from your workspace."
        icon={Activity}
      />

      {activities.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No recent activity"
          description="Workspace activities will appear here when updates are made."
        />
      ) : (
        <div className="space-y-5 py-2">
          {activities.map((activity, index) => {
            const activityId =
              activity?.id ||
              activity?._id ||
              `${getActivityText(activity)}-${index}`;

            const userName = getActivityUser(activity);

            return (
              <div key={activityId} className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tf-primary)]/10 text-xs font-semibold text-[var(--tf-primary)]">
                  {getInitials(userName)}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-6 text-[var(--tf-text)]">
                    <span className="font-semibold">{userName}</span>{" "}
                    {getActivityText(activity)}
                  </p>

                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    {formatDate(getActivityDate(activity))}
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
