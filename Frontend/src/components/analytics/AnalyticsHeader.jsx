import { RefreshCw } from "lucide-react";

const roleLabels = {
  admin: "Administrator",
  team_manager: "Team Manager",
  team_leader: "Team Leader",
  member: "Team Member",
};

export default function AnalyticsHeader({
  role,
  onRefresh,
  refreshing = false,
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <p className="text-sm font-medium text-[var(--tf-primary)]">
          {roleLabels[role] || "Workspace"}
        </p>

        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--tf-text)]">
          Analytics
        </h1>

        <p className="mt-1 text-sm text-[var(--tf-muted)]">
          Track task progress, project performance and team productivity.
        </p>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        disabled={refreshing}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-4 py-2.5 text-sm font-medium text-[var(--tf-text)] transition hover:bg-[var(--tf-surface-secondary)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
        Refresh
      </button>
    </div>
  );
}
