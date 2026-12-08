
import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  RefreshCw,
  CalendarDays,
  AlertCircle,
} from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";
import LoadingState from "../../../components/ui/LoadingState";

import managerAnalyticsService from "../../services/managerAnalyticsService";

import ManagerAnalyticsStats from "../../components/analytics/ManagerAnalyticsStats";
import ManagerTaskAnalytics from "../../components/analytics/ManagerTaskAnalytics";
import ManagerProjectAnalytics from "../../components/analytics/ManagerProjectAnalytics";
import ManagerPriorityAnalytics from "../../components/analytics/ManagerPriorityAnalytics";
import ManagerTrendChart from "../../components/analytics/ManagerTrendChart";
import ManagerTeamPerformance from "../../components/analytics/ManagerTeamPerformance";
import ManagerMemberPerformance from "../../components/analytics/ManagerMemberPerformance";
import ManagerWorkloadAnalytics from "../../components/analytics/ManagerWorkloadAnalytics";

export default function ManagerAnalytics() {
  const [analytics, setAnalytics] = useState({
    overview: null,
    teams: [],
    members: [],
    workload: [],
    trends: [],
    trendPeriod: "daily",
  });

  const [period, setPeriod] = useState("daily");
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(
    async (showRefresh = false) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const result = await managerAnalyticsService.getDashboardData({
          period,
          days,
        });

        setAnalytics(result);
      } catch (err) {
        console.error("Manager analytics error:", err);

        setError(
          err.response?.data?.detail ||
            err.response?.data?.message ||
            "Unable to load analytics. Please try again.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period, days],
  );

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return <LoadingState message="Loading manager analytics..." />;
  }

  if (error && !analytics.overview) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Analytics"
          description="Monitor project, team, and task performance."
          icon={BarChart3}
        />

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
            <div className="flex-1">
              <p className="font-medium text-red-700 dark:text-red-300">
                Analytics could not be loaded
              </p>
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
              <div className="mt-4">
                <Button
                  variant="outline"
                  onClick={() => loadAnalytics()}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Try Again
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const overview = analytics.overview || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics & Performance"
        description="Track project progress, team productivity, task trends, and workload."
        icon={BarChart3}
        actions={
          <Button
            variant="outline"
            onClick={() => loadAnalytics(true)}
            disabled={refreshing}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Analytics period controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-[var(--tf-muted)]" />
          <div>
            <p className="text-sm font-semibold text-[var(--tf-text)]">
              Trend Period
            </p>
            <p className="text-xs text-[var(--tf-muted)]">
              Select the period shown in the task trend chart
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] px-3 py-2 text-sm text-[var(--tf-text)] outline-none focus:border-indigo-500"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>

          <select
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] px-3 py-2 text-sm text-[var(--tf-text)] outline-none focus:border-indigo-500"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={180}>Last 180 days</option>
            <option value={365}>Last 365 days</option>
          </select>
        </div>
      </div>

      {/* KPI cards */}
      <section>
        <ManagerAnalyticsStats overview={overview} />
      </section>

      {/* Task and project analytics */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ManagerTaskAnalytics
          data={overview.task_analytics || {}}
        />
        <ManagerProjectAnalytics
          data={overview.project_analytics || {}}
        />
      </section>

      {/* Priority and task trends */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ManagerPriorityAnalytics
          data={overview.priority_analytics || {}}
        />
        <ManagerTrendChart
          data={analytics.trends}
          period={analytics.trendPeriod}
        />
      </section>

      {/* Team performance */}
      <section>
        <ManagerTeamPerformance teams={analytics.teams} />
      </section>

      {/* Member performance and workload */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ManagerMemberPerformance members={analytics.members} />
        <ManagerWorkloadAnalytics members={analytics.workload} />
      </section>
    </div>
  );
}
