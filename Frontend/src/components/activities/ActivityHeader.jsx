
import { Activity, Clock } from "lucide-react";

export default function ActivityHeader({ count = 0, type = "Project" }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--tf-surface-secondary)]">
          <Activity size={22} className="text-[var(--tf-primary)]" />
        </div>

        <div>
          <h1 className="text-xl font-bold text-[var(--tf-text)]">
            {type} Activities
          </h1>
          <p className="text-sm text-[var(--tf-muted)]">
            View the history of actions and updates.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm text-[var(--tf-muted)]">
        <Clock size={16} />
        {count} {count === 1 ? "activity" : "activities"}
      </div>
    </div>
  );
}
