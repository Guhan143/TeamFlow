
import { useCallback, useEffect, useState } from "react";

import {
  FileBarChart,
  RefreshCw,
  Download,
  FolderKanban,
  ListTodo,
  Users,
  UsersRound,
  CalendarClock,
  AlertCircle,
} from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";
import LoadingState from "../../../components/ui/LoadingState";

import managerReportService from "../../services/managerReportService";

import ManagerReportStats from "../../components/reports/ManagerReportStats";
import ManagerReportFilters from "../../components/reports/ManagerReportFilters";
import ManagerReportCharts from "../../components/reports/ManagerReportCharts";
import ManagerReportTable from "../../components/reports/ManagerReportTable";
import ManagerDeadlineReport from "../../components/reports/ManagerDeadlineReport";

// --------------------------------------------------
// INITIAL FILTERS
// --------------------------------------------------

const initialFilters = {
  start_date: "",
  end_date: "",
  project_id: "",
  team_id: "",
  member_id: "",
  status: "",
  project_status: "",
  priority: "",
  period: "daily",
};

// --------------------------------------------------
// REPORT TABS
// --------------------------------------------------

const reportTabs = [
  {
    key: "projects",
    label: "Projects",
    icon: FolderKanban,
  },
  {
    key: "tasks",
    label: "Tasks",
    icon: ListTodo,
  },
  {
    key: "teams",
    label: "Teams",
    icon: UsersRound,
  },
  {
    key: "members",
    label: "Members",
    icon: Users,
  },
  {
    key: "deadlines",
    label: "Deadlines",
    icon: CalendarClock,
  },
];

// --------------------------------------------------
// BUILD API FILTERS
// --------------------------------------------------

const buildApiFilters = (filters) => {
  const result = {};

  if (filters.start_date) {
    result.start_date =
      `${filters.start_date}T00:00:00+05:30`;
  }

  if (filters.end_date) {
    result.end_date =
      `${filters.end_date}T23:59:59+05:30`;
  }

  const filterKeys = [
    "project_id",
    "team_id",
    "member_id",
    "status",
    "project_status",
    "priority",
  ];

  filterKeys.forEach((key) => {
    if (filters[key]) {
      result[key] = filters[key];
    }
  });

  result.period = filters.period || "daily";

  return result;
};

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function ManagerReports() {
  const [filters, setFilters] = useState(initialFilters);

  const [activeTab, setActiveTab] = useState("projects");

  const [reportData, setReportData] = useState({
    overview: null,
    projects: [],
    tasks: [],
    teams: [],
    members: [],
    deadlines: {
      overdue_tasks: [],
      upcoming_tasks: [],
      overdue_projects: [],
      upcoming_projects: [],
      overdue_count: 0,
      upcoming_count: 0,
    },
    trends: {
      period: "daily",
      data: [],
    },
    filterOptions: {
      projects: [],
      teams: [],
      members: [],
    },
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");

  // --------------------------------------------------
  // LOAD REPORTS
  // --------------------------------------------------

  const loadReports = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const apiFilters = buildApiFilters(filters);

        const result =
          await managerReportService.getDashboardData(apiFilters);

        setReportData({
          overview: result.overview || null,

          projects: result.projects || [],
          tasks: result.tasks || [],
          teams: result.teams || [],
          members: result.members || [],

          deadlines: result.deadlines || {
            overdue_tasks: [],
            upcoming_tasks: [],
            overdue_projects: [],
            upcoming_projects: [],
            overdue_count: 0,
            upcoming_count: 0,
          },

          trends: result.trends || {
            period: filters.period,
            data: [],
          },

          filterOptions: result.filterOptions || {
            projects: [],
            teams: [],
            members: [],
          },
        });
      } catch (err) {
        console.error("Manager report loading error:", err);

        setError(
          err.response?.data?.detail ||
            err.response?.data?.message ||
            "Unable to load reports. Please try again.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters],
  );

  // --------------------------------------------------
  // INITIAL LOAD AND FILTER CHANGE
  // --------------------------------------------------

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  // --------------------------------------------------
  // FILTER HANDLERS
  // --------------------------------------------------

  const handleFilterChange = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setExportError("");
  };

  const resetFilters = () => {
    setFilters(initialFilters);
    setExportError("");
  };

  // --------------------------------------------------
  // CSV EXPORT
  // --------------------------------------------------

  const handleExport = async () => {
    try {
      setExporting(true);
      setExportError("");

      const response =
        await managerReportService.exportReport(
          activeTab,
          buildApiFilters(filters),
        );

      const blob = new Blob(
        [response.data],
        {
          type: "text/csv;charset=utf-8;",
        },
      );

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = `teamflow_${activeTab}_report.csv`;

      document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Report export error:", err);

      setExportError(
        err.response?.data?.detail ||
          "Unable to export this report. Please try again.",
      );
    } finally {
      setExporting(false);
    }
  };

  // --------------------------------------------------
  // SELECTED REPORT DATA
  // --------------------------------------------------

  const selectedReportData = {
    projects: reportData.projects,
    tasks: reportData.tasks,
    teams: reportData.teams,
    members: reportData.members,
  };

  const currentTab = reportTabs.find(
    (tab) => tab.key === activeTab,
  );

  // --------------------------------------------------
  // INITIAL LOADING
  // --------------------------------------------------

  if (loading) {
    return (
      <LoadingState message="Preparing manager reports..." />
    );
  }

  // --------------------------------------------------
  // INITIAL ERROR
  // --------------------------------------------------

  if (error && !reportData.overview) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Reports"
          description="Review project, team, member, task and deadline reports."
          icon={FileBarChart}
        />

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />

            <div className="flex-1">
              <p className="font-semibold text-red-700 dark:text-red-300">
                Unable to load reports
              </p>

              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {error}
              </p>

              <div className="mt-4">
                <Button
                  onClick={() => loadReports()}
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

  // --------------------------------------------------
  // MAIN PAGE
  // --------------------------------------------------

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <PageHeader
        title="Reports & Insights"
        description="Explore your projects, tasks, teams, members and deadlines."
        icon={FileBarChart}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => loadReports(true)}
              disabled={refreshing}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${
                  refreshing ? "animate-spin" : ""
                }`}
              />

              Refresh
            </Button>

            <Button
              onClick={handleExport}
              disabled={exporting}
            >
              <Download className="mr-2 h-4 w-4" />

              {exporting
                ? "Exporting..."
                : "Export CSV"}
            </Button>
          </div>
        }
      />

      {/* LOAD ERROR */}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
          {error}
        </div>
      )}

      {/* EXPORT ERROR */}

      {exportError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
          {exportError}
        </div>
      )}

      {/* REPORT OVERVIEW */}

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--tf-text)]">
            Report Overview
          </h2>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Summary of records matching the current filters
          </p>
        </div>

        <ManagerReportStats
          overview={reportData.overview || {}}
        />
      </section>

      {/* REPORT FILTERS */}

      <ManagerReportFilters
        filters={filters}
        options={reportData.filterOptions}
        onChange={handleFilterChange}
        onReset={resetFilters}
      />

      {/* ANALYTICS AND TRENDS */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--tf-text)]">
            Analytics & Trends
          </h2>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Visual summary of task distribution and productivity
          </p>
        </div>

        <select
          value={filters.period}
          onChange={(event) =>
            handleFilterChange(
              "period",
              event.target.value,
            )
          }
          className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none focus:border-indigo-500"
        >
          <option value="daily">
            Daily Trends
          </option>

          <option value="weekly">
            Weekly Trends
          </option>

          <option value="monthly">
            Monthly Trends
          </option>
        </select>
      </div>

      <ManagerReportCharts
        overview={reportData.overview || {}}
        trends={reportData.trends}
      />

      {/* DETAILED REPORTS */}

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--tf-text)]">
            Detailed Reports
          </h2>

          <p className="mt-1 text-sm text-[var(--tf-muted)]">
            Select a report category to inspect its records
          </p>
        </div>

        {/* REPORT TABS */}

        <div className="flex gap-2 overflow-x-auto border-b border-[var(--tf-border)] pb-2">
          {reportTabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setExportError("");
                }}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                  selected
                    ? "bg-indigo-600 text-white"
                    : "text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
                }`}
              >
                <Icon className="h-4 w-4" />

                {tab.label}
              </button>
            );
          })}
        </div>

        {/* SELECTED REPORT */}

        {activeTab === "deadlines" ? (
          <ManagerDeadlineReport
            data={reportData.deadlines}
          />
        ) : (
          <ManagerReportTable
            reportType={activeTab}
            data={selectedReportData[activeTab] || []}
            loading={refreshing}
          />
        )}

        <p className="text-xs text-[var(--tf-muted)]">
          Showing {currentTab?.label || "report"} data based on your current filters and manager access permissions.
        </p>
      </section>
    </div>
  );
}
