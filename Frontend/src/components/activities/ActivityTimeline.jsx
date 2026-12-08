import { useCallback, useEffect, useState } from "react";
import { RefreshCw, AlertCircle, Activity } from "lucide-react";

import activityService from "../../services/activityService";
import Card from "../ui/Card";
import Button from "../ui/Button";
import ActivityItem from "./ActivityItem";

function ActivitySkeleton() {
  return (
    <div className="space-y-6 py-4">
      {[1, 2, 3].map((item) => (
        <div key={item} className="flex gap-4">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-[var(--tf-surface-secondary)]" />

          <div className="flex-1 space-y-3 pt-2">
            <div className="h-3 w-3/4 animate-pulse rounded bg-[var(--tf-surface-secondary)]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--tf-surface-secondary)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ActivityTimeline({
  projectId,
  taskId,
}) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchActivities = useCallback(async () => {
    if (!taskId && !projectId) {
      setActivities([]);
      setError("Task or project information is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = taskId
        ? await activityService.getTaskActivities(taskId)
        : await activityService.getProjectActivities(projectId);

      const data = Array.isArray(response)
        ? response
        : response?.items || [];

      setActivities(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load activity history."
      );
    } finally {
      setLoading(false);
    }
  }, [projectId, taskId]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  return (
    <Card className="space-y-5">
      {/* HEADER */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--tf-text)]">
            Activity History
          </h2>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Track important actions and updates.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={fetchActivities}
          disabled={loading}
          aria-label="Refresh activities"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </Button>
      </div>

      {/* LOADING */}
      {loading ? (
        <ActivitySkeleton />
      ) : error ? (
        /* ERROR */
        <div className="flex flex-col items-center gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-6 text-center">
          <AlertCircle
            size={28}
            className="text-red-500"
          />

          <div>
            <p className="font-medium text-[var(--tf-text)]">
              Unable to load activities
            </p>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              {error}
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={fetchActivities}
          >
            Try Again
          </Button>
        </div>
      ) : activities.length === 0 ? (
        /* EMPTY STATE */
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] px-4 py-12 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--tf-surface)]">
            <Activity
              size={22}
              className="text-[var(--tf-muted)]"
            />
          </div>

          <p className="font-semibold text-[var(--tf-text)]">
            No activities yet
          </p>

          <p className="mt-1 max-w-sm text-sm text-[var(--tf-muted)]">
            Activities will appear here when actions are performed.
          </p>
        </div>
      ) : (
        /* TIMELINE */
        <div className="relative">
          <div className="absolute bottom-2 left-5 top-2 w-px bg-[var(--tf-border)]" />

          <div className="relative">
            {activities.map((activity, index) => (
              <ActivityItem
                key={
                  activity.id ||
                  activity._id ||
                  `${activity.action}-${activity.created_at}-${index}`
                }
                activity={activity}
              />
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}