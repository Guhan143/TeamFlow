
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw, X, ChartNoAxesCombined } from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";

import AnalyticsFilters from "../../components/analytics/AnalyticsFilters";
import AnalyticsOverview from "../../components/analytics/AnalyticsOverview";
import TaskAnalytics from "../../components/analytics/TaskAnalytics";
import ProjectAnalytics from "../../components/analytics/ProjectAnalytics";
import PriorityAnalytics from "../../components/analytics/PriorityAnalytics";
import TeamPerformance from "../../components/analytics/TeamPerformance";
import MemberPerformance from "../../components/analytics/MemberPerformance";
import WorkloadAnalytics from "../../components/analytics/WorkloadAnalytics";
import AnalyticsTrends from "../../components/analytics/AnalyticsTrends";

import analyticsService from "../../services/analyticsService";

const initialAnalytics = {
  overview: null,
  tasks: null,
  projects: null,
  teams: [],
  members: [],
  workload: [],
  trends: [],
};

const getErrorMessage = (error, fallback) => {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(initialAnalytics);

  const [period, setPeriod] = useState("daily");
  const [days, setDays] = useState(7);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // --------------------------------------------------
  // Fetch Analytics
  // --------------------------------------------------

  const fetchAnalytics = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const results = await Promise.allSettled([
          analyticsService.getOverview(),
          analyticsService.getTasks(),
          analyticsService.getProjects(),
          analyticsService.getTeams(),
          analyticsService.getMembers(),
          analyticsService.getWorkload(),
          analyticsService.getTrends({ period, days }),
        ]);

        const [
          overviewResult,
          tasksResult,
          projectsResult,
          teamsResult,
          membersResult,
          workloadResult,
          trendsResult,
        ] = results;

        const failedResults = results.filter(
          (result) => result.status === "rejected"
        );

        const getValue = (result) =>
          result.status === "fulfilled" ? result.value : null;

        const overview = getValue(overviewResult);
        const tasks = getValue(tasksResult);
        const projects = getValue(projectsResult);
        const teamsResponse = getValue(teamsResult);
        const membersResponse = getValue(membersResult);
        const workloadResponse = getValue(workloadResult);
        const trendsResponse = getValue(trendsResult);

        setAnalytics({
          overview,
          tasks,
          projects,
          teams: teamsResponse?.teams || [],
          members: membersResponse?.members || [],
          workload: workloadResponse?.members || [],
          trends: trendsResponse?.data || [],
        });

        if (failedResults.length > 0) {
          setError(
            getErrorMessage(
              failedResults[0].reason,
              "Some analytics information could not be loaded."
            )
          );
        }
      } catch (err) {
        setError(
          getErrorMessage(
            err,
            "Unable to load analytics information."
          )
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period, days]
  );

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // --------------------------------------------------
  // Analytics Data
  // --------------------------------------------------

  const role = analytics.overview?.role || "member";

  const priorityData =
    analytics.overview?.priority_analytics ||
    analytics.tasks?.priority_analytics ||
    analytics.tasks?.priority_distribution ||
    {};

  const hasAnalyticsData = Boolean(
    analytics.overview ||
    analytics.tasks ||
    analytics.projects ||
    analytics.teams.length ||
    analytics.members.length ||
    analytics.workload.length ||
    analytics.trends.length
  );

  // --------------------------------------------------
  // Initial Loading
  // --------------------------------------------------

  if (loading && !hasAnalyticsData) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
        <RefreshCw
          size={28}
          className="animate-spin text-[var(--tf-primary)]"
        />

        <p className="text-sm text-[var(--tf-muted)]">
          Loading analytics...
        </p>
      </div>
    );
  }

  // --------------------------------------------------
  // Full Page Error
  // --------------------------------------------------

  if (!hasAnalyticsData && error) {
    return (
      <div className="w-full min-w-0">
        <Card padding="lg">
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <div className="rounded-xl bg-[var(--tf-danger)]/10 p-4">
              <AlertCircle
                size={28}
                className="text-[var(--tf-danger)]"
              />
            </div>

            <div>
              <h3 className="font-semibold text-[var(--tf-text)]">
                Analytics could not be loaded
              </h3>

              <p className="mt-2 text-sm text-[var(--tf-muted)]">
                {error}
              </p>
            </div>

            <Button
              variant="primary"
              onClick={() => fetchAnalytics(true)}
              loading={refreshing}
              disabled={refreshing}
            >
              <RefreshCw size={15} />
              Try Again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // --------------------------------------------------
  // Analytics Page
  // --------------------------------------------------

  return (
    <div className="w-full min-w-0 space-y-6">

      {/* Page Header */}

      <PageHeader
        title="Analytics"
        description="Monitor workspace performance, project progress, team productivity and workload."
        icon={ChartNoAxesCombined}
        actions={
          <Button
            variant="outline"
            onClick={() => fetchAnalytics(true)}
            disabled={refreshing}
            loading={refreshing}
          >
            <RefreshCw size={16} />
            Refresh
          </Button>
        }
      />

      {/* Analytics Filters */}

      <Card padding="md">
        <AnalyticsFilters
          period={period}
          days={days}
          onPeriodChange={setPeriod}
          onDaysChange={setDays}
        />
      </Card>

      {/* Partial API Error */}

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-[var(--tf-danger)]"
            />

            <div>
              <p className="text-sm font-medium text-[var(--tf-danger)]">
                Some analytics data could not be loaded
              </p>

              <p className="mt-1 text-sm text-[var(--tf-muted)]">
                {error}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setError("")}
            aria-label="Dismiss error message"
          >
            <X size={16} />
          </Button>
        </div>
      )}

      {/* Overview KPI Cards */}

      {analytics.overview && (
        <AnalyticsOverview data={analytics.overview} />
      )}

      {/* Task and Project Analytics */}

      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2">
        {analytics.tasks && (
          <TaskAnalytics data={analytics.tasks} />
        )}

        {analytics.projects && (
          <ProjectAnalytics data={analytics.projects} />
        )}
      </div>

      {/* Priority and Trends */}

      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2">
        <PriorityAnalytics data={priorityData} />

        <AnalyticsTrends
          data={analytics.trends}
          period={period}
        />
      </div>

      {/* Team Performance */}

      {role !== "member" && (
        <TeamPerformance data={analytics.teams} />
      )}

      {/* Member Performance */}

      <MemberPerformance
        data={analytics.members}
        role={role}
      />

      {/* Workload Distribution */}

      <WorkloadAnalytics data={analytics.workload} />
    </div>
  );
}
