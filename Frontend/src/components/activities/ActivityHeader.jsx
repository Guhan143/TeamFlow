
import { Activity, Clock } from "lucide-react";

export default function ActivityHeader({
  count = 0,
  type = "Project",
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)]">
          <Activity
            size={23}
            className="text-[var(--tf-primary)]"
          />
        </div>

        <div>
          <h1 className="text-xl font-bold text-[var(--tf-text)]">
            {type} Activities
          </h1>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            View the history of actions and updates.
          </p>
        </div>
      </div>

      <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2 text-sm">
        <Clock size={15} className="text-[var(--tf-muted)]" />

        <span className="font-semibold text-[var(--tf-text)]">
          {count.toLocaleString("en-IN")}
        </span>

        <span className="text-[var(--tf-muted)]">
          {count === 1 ? "Activity" : "Activities"}
        </span>
      </div>
    </div>
  );
}
