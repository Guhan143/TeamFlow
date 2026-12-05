
import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import activityService from "../../services/activityService";
import ActivityItem from "./ActivityItem";

export default function ActivityTimeline({
  projectId,
  taskId,
}) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchActivities = async () => {
    try {
      setLoading(true);
      setError("");

      const data = taskId
        ? await activityService.getTaskActivities(taskId)
        : await activityService.getProjectActivities(projectId);

      setActivities(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load activity history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, [projectId, taskId]);

  return (
    <section className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--tf-text)]">
            Activity History
          </h2>
          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Track important actions and updates.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchActivities}
          disabled={loading}
          className="rounded-lg border border-[var(--tf-border)] p-2 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)] disabled:opacity-50"
          aria-label="Refresh activities"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
        </button>
      </div>

      {loading ? (
        <div className="space-y-5 py-4">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex gap-4">
              <div className="h-10 w-10 animate-pulse rounded-full bg-[var(--tf-surface-secondary)]" />
              <div className="flex-1 space-y-2 pt-2">
                <div className="h-3 w-3/4 animate-pulse rounded bg-[var(--tf-surface-secondary)]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--tf-surface-secondary)]" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            type="button"
            onClick={fetchActivities}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : activities.length === 0 ? (
        <div className="py-12 text-center">
          <p className="font-medium text-[var(--tf-text)]">
            No activities yet
          </p>
          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Activities will appear here when actions are performed.
          </p>
        </div>
      ) : (
        <div className="relative">
          <div className="absolute bottom-2 left-5 top-2 w-px bg-[var(--tf-border)]" />

          <div className="relative">
            {activities.map((activity) => (
              <ActivityItem
                key={activity.id}
                activity={activity}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
