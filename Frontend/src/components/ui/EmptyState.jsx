
import { Inbox } from "lucide-react";

export default function EmptyState({
  icon: Icon = Inbox,
  title = "No data available",
  description = "There is nothing to display here yet.",
  action,
}) {
  return (
    <div className="tf-anim-up flex flex-col items-center justify-center px-5 py-14 text-center">
      <div className="rounded-2xl bg-[var(--tf-primary)]/10 p-4 text-[var(--tf-primary)] transition-transform duration-300 hover:scale-110 hover:rotate-3">
        <Icon size={28} strokeWidth={1.8} />
      </div>

      <h3 className="mt-4 text-sm font-bold text-[var(--tf-text)]">
        {title}
      </h3>

      <p className="mt-1 max-w-sm text-xs leading-5 text-[var(--tf-muted)]">
        {description}
      </p>

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
