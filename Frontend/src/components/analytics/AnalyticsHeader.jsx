
import { RefreshCw, ChartNoAxesCombined } from "lucide-react";
import Button from "../ui/Button";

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
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
          <ChartNoAxesCombined size={23} />
        </div>

        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--tf-primary)]">
            {roleLabels[role] || "Workspace"}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--tf-text)] sm:text-3xl">
            Analytics
          </h1>

          <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--tf-muted)]">
            Track task progress, project performance and team productivity.
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        size="md"
        onClick={onRefresh}
        disabled={refreshing}
        loading={refreshing}
        className="shrink-0"
      >
        {!refreshing && <RefreshCw size={16} />}
        Refresh
      </Button>
    </div>
  );
}
