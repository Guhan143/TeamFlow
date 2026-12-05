
import { Inbox } from "lucide-react";

export default function EmptyState({
  icon: Icon = Inbox,
  title = "No data available",
  description = "There is nothing to display here yet.",
  action,
}) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
      <div className="rounded-2xl bg-[var(--tf-surface-secondary)] p-4 text-[var(--tf-muted)]">
        <Icon size={28} />
      </div>

      <h3 className="mt-4 text-sm font-semibold">
        {title}
      </h3>

      <p className="mt-1 max-w-sm text-xs leading-5 text-[var(--tf-muted)]">
        {description}
      </p>

      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
