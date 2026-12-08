
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, RefreshCw } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import LoadingState from "../../../components/ui/LoadingState";

import { dashboardService } from "../../../services/dashboardService";

import ManagerKpiCards from "../../components/dashboard/ManagerKpiCards";
import ManagerProjectOverview from "../../components/dashboard/ManagerProjectOverview";
import ManagerTaskOverview from "../../components/dashboard/ManagerTaskOverview";
import ManagerRecentActivity from "../../components/dashboard/ManagerRecentActivity";
import ManagerWorkspaceSnapshot from "../../components/dashboard/ManagerWorkspaceSnapshot";

export default function ManagerDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await dashboardService.getOverview();

      setDashboard(response?.data || response || null);
    } catch (err) {
      console.error("Manager dashboard error:", err);

      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "Unable to load your dashboard. Please try again.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return <LoadingState message="Loading manager dashboard..." />;
  }

  if (error && !dashboard) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Manager Dashboard"
          description="Monitor your projects, teams, and task progress."
        />

        <Card className="border border-[var(--tf-border)]">
          <div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
              <AlertCircle size={24} />
            </div>

            <div>
              <h3 className="font-semibold text-[var(--tf-text)]">
                Dashboard unavailable
              </h3>
              <p className="mt-1 max-w-md text-sm text-[var(--tf-muted)]">
                {error}
              </p>
            </div>

            <Button onClick={() => fetchDashboard()}>
              <RefreshCw size={16} className="mr-2" />
              Try again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const stats = dashboard?.stats || {};
  const taskSummary = dashboard?.task_summary || {};
  const projectSummary = dashboard?.project_summary || {};

  const recentActivities = Array.isArray(dashboard?.recent_activities)
    ? dashboard.recent_activities
    : [];

  const upcomingDeadlines = Array.isArray(dashboard?.upcoming_deadlines)
    ? dashboard.upcoming_deadlines
    : [];

  return (
    <div className="space-y-7">
      <PageHeader
        title="Manager Dashboard"
        description="Monitor your assigned projects, teams, tasks, and overall delivery progress."
        actions={
          <Button
            variant="secondary"
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={`mr-2 ${refreshing ? "animate-spin" : ""}`}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
        }
      />

      {error && dashboard && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-[var(--tf-text)]">
          <AlertTriangle size={18} className="shrink-0 text-amber-500" />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchDashboard(true)}
            className="ml-auto font-medium text-[var(--tf-primary)]"
          >
            Retry
          </button>
        </div>
      )}

      <section>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--tf-text)]">
            Workspace Overview
          </h2>
          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            A quick look at your assigned workspace.
          </p>
        </div>

        <ManagerKpiCards stats={stats} />
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ManagerTaskOverview
          stats={stats}
          taskSummary={taskSummary}
        />

        <ManagerProjectOverview
          stats={stats}
          projectSummary={projectSummary}
        />
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ManagerTaskOverview
            stats={stats}
            taskSummary={taskSummary}
            showCompletionOnly
          />
        </div>

        <ManagerWorkspaceSnapshot
          stats={stats}
          projectSummary={projectSummary}
          taskSummary={taskSummary}
          upcomingDeadlines={upcomingDeadlines}
        />
      </section>

      <section>
        <ManagerRecentActivity activities={recentActivities} />
      </section>
    </div>
  );
}
