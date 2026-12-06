
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  BarChart3,
  FileBarChart,
  Filter,
  FolderKanban,
  ListTodo,
  LoaderCircle,
  RefreshCw,
  Users,
  X,
  CalendarClock,
} from "lucide-react";

import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import PageHeader from "../../components/common/PageHeader";

import ReportKpiCards from "../../components/reports/ReportKpiCards";
import ReportFilters from "../../components/reports/ReportFilters";

import {
  OverviewSection,
  ProjectsSection,
  TasksSection,
  TeamsSection,
  MembersSection,
  DeadlinesSection,
  TrendsSection,
} from "../../components/reports/ReportSections";

import { reportService } from "../../services/reportService";

import {
  EMPTY_OVERVIEW,
  REPORT_TABS,
  getRows,
  getErrorMessage,
  makeDateFilters,
} from "../../utils/reportUtils";

const TAB_ICONS = {
  overview: BarChart3,
  projects: FolderKanban,
  tasks: ListTodo,
  teams: Users,
  members: Users,
  deadlines: CalendarClock,
  trends: BarChart3,
};

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("overview");

  const [overview, setOverview] = useState(EMPTY_OVERVIEW);
  const [reportData, setReportData] = useState([]);
  const [deadlineData, setDeadlineData] = useState(null);
  const [trendData, setTrendData] = useState([]);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  // Filters
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [search, setSearch] = useState("");

  const [showFilters, setShowFilters] = useState(true);

  const filters = useMemo(
    () =>
      makeDateFilters(
        startDate,
        endDate,
        status,
        priority,
        search
      ),
    [startDate, endDate, status, priority, search]
  );

  const tabTitle =
    REPORT_TABS.find((tab) => tab.id === activeTab)?.label ||
    "Overview";

  // ------------------------------------------------
  // Load report data
  // ------------------------------------------------

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const overviewPromise = reportService.getOverview(filters);

      let dataPromise;

      switch (activeTab) {
        case "projects":
          dataPromise = reportService.getProjects(filters);
          break;

        case "tasks":
          dataPromise = reportService.getTasks(filters);
          break;

        case "teams":
          dataPromise = reportService.getTeams(filters);
          break;

        case "members":
          dataPromise = reportService.getMembers(filters);
          break;

        case "deadlines":
          dataPromise = reportService.getDeadlines(filters);
          break;

        case "trends":
          dataPromise = reportService.getTrends(filters);
          break;

        default:
          dataPromise = Promise.resolve(null);
      }

      const [overviewResult, dataResult] = await Promise.all([
        overviewPromise,
        dataPromise,
      ]);

      setOverview({
        ...EMPTY_OVERVIEW,
        ...(overviewResult || {}),
      });

      if (activeTab === "deadlines") {
        setDeadlineData(dataResult);
        setReportData([]);
        setTrendData([]);
      } else if (activeTab === "trends") {
        setTrendData(
          getRows(dataResult, ["data", "trends", "items"])
        );

        setReportData([]);
        setDeadlineData(null);
      } else {
        setReportData(
          getRows(dataResult, [
            "projects",
            "tasks",
            "teams",
            "members",
            "items",
            "data",
          ])
        );

        setDeadlineData(null);
        setTrendData([]);
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setReportData([]);
      setDeadlineData(null);
      setTrendData([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, filters]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  // ------------------------------------------------
  // Reset filters
  // ------------------------------------------------

  const clearFilters = () => {
    setStartDate("");
    setEndDate("");
    setStatus("");
    setPriority("");
    setSearch("");
  };

  // ------------------------------------------------
  // CSV export
  // ------------------------------------------------

  const handleExport = async () => {
    const exportTypes = {
      projects: "projects",
      tasks: "tasks",
      teams: "teams",
      members: "members",
      deadlines: "deadlines",
    };

    const reportType = exportTypes[activeTab];

    if (!reportType) {
      setError(
        "CSV export is available for project, task, team, member and deadline reports."
      );
      return;
    }

    setExporting(true);
    setError("");

    try {
      const response = await reportService.exportReport(
        reportType,
        filters
      );

      const blob = new Blob([response.data], {
        type: "text/csv;charset=utf-8;",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `teamflow-${reportType}-report.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  // ------------------------------------------------
  // Record count
  // ------------------------------------------------

  const recordCount =
    activeTab === "overview"
      ? "Summary"
      : activeTab === "deadlines"
        ? "Deadline records"
        : `${
            activeTab === "trends"
              ? trendData.length
              : reportData.length
          } records`;

  // ------------------------------------------------
  // Render
  // ------------------------------------------------

  return (
    <div className="space-y-6 pb-6">
      {/* Header */}

      <PageHeader
        title="Reports"
        description="Detailed project, task and team performance reports."
        icon={FileBarChart}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowFilters((value) => !value)}
            >
              <Filter size={16} />
              Filters
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={loadReport}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </Button>

            <Button
              type="button"
              variant="primary"
              onClick={handleExport}
              disabled={exporting || loading}
            >
              {exporting ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <ArrowDownToLine size={16} />
              )}
              Export CSV
            </Button>
          </>
        }
      />

      {/* KPI cards */}

      <ReportKpiCards overview={overview} />

      {/* Report tabs */}

      <Card padding={2}>
        <div className="flex gap-1.5 overflow-x-auto">
          {REPORT_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = TAB_ICONS[tab.id] || FileBarChart;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                  active
                    ? "bg-[var(--tf-primary)] text-white shadow-sm"
                    : "text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Filters */}

      {showFilters && (
        <ReportFilters
          startDate={startDate}
          endDate={endDate}
          status={status}
          priority={priority}
          search={search}
          setStartDate={setStartDate}
          setEndDate={setEndDate}
          setStatus={setStatus}
          setPriority={setPriority}
          setSearch={setSearch}
          onReset={clearFilters}
          activeTab={activeTab}
        />
      )}

      {/* Error */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[var(--tf-danger)]/20 bg-[var(--tf-danger)]/5 p-4"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--tf-danger)]/10">
            <AlertCircle
              size={18}
              className="text-[var(--tf-danger)]"
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--tf-danger)]">
              Report request failed
            </p>
            <p className="mt-1 break-words text-sm text-[var(--tf-danger)]">
              {error}
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </Button>
        </div>
      )}

      {/* Report content */}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight text-[var(--tf-text)]">
                {tabTitle} Report
              </h2>

              {!loading && (
                <Badge variant="neutral">
                  {recordCount}
                </Badge>
              )}
            </div>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              Generated from your TeamFlow workspace data.
            </p>
          </div>
        </div>

        {loading ? (
          <Card>
            <div className="flex min-h-64 flex-col items-center justify-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--tf-primary)]/10">
                <LoaderCircle
                  size={25}
                  className="animate-spin text-[var(--tf-primary)]"
                />
              </div>

              <div className="text-center">
                <p className="text-sm font-semibold text-[var(--tf-text)]">
                  Loading {tabTitle.toLowerCase()} report
                </p>
                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Please wait while we prepare your report.
                </p>
              </div>
            </div>
          </Card>
        ) : (
          <>
            {activeTab === "overview" && (
              <OverviewSection overview={overview} />
            )}

            {activeTab === "projects" && (
              <Card>
                <ProjectsSection rows={reportData} />
              </Card>
            )}

            {activeTab === "tasks" && (
              <Card>
                <TasksSection rows={reportData} />
              </Card>
            )}

            {activeTab === "teams" && (
              <Card>
                <TeamsSection rows={reportData} />
              </Card>
            )}

            {activeTab === "members" && (
              <Card>
                <MembersSection rows={reportData} />
              </Card>
            )}

            {activeTab === "deadlines" && (
              <DeadlinesSection data={deadlineData} />
            )}

            {activeTab === "trends" && (
              <TrendsSection data={trendData} />
            )}
          </>
        )}
      </section>

      {/* Footer */}

      <div className="flex items-center gap-2 border-t border-[var(--tf-border)] pt-4">
        <FileBarChart size={14} className="text-[var(--tf-muted)]" />
        <p className="text-xs text-[var(--tf-muted)]">
          Reports are generated using the data and permissions available
          to your account.
        </p>
      </div>
    </div>
  );
}
