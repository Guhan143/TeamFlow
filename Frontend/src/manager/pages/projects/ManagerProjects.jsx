import { useCallback, useEffect, useState } from "react";
import { FolderKanban, RefreshCw } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";

import ManagerProjectStats from "../../components/projects/ManagerProjectStats";
import ManagerProjectFilters from "../../components/projects/ManagerProjectFilters";
import ManagerProjectTable from "../../components/projects/ManagerProjectTable";
import ManagerProjectDetails from "../../components/projects/ManagerProjectDetails";
import ManagerProjectAnalytics from "../../components/projects/ManagerProjectAnalytics";
import managerProjectService from "../../services/managerProjectService";

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
  search: "",
  status: "",
  priority: "",
};

const ASSIGNMENT_TABS = [
  {
    id: "all",
    label: "All Projects",
  },
  {
    id: "pending",
    label: "Pending Assignment",
  },
  {
    id: "assigned",
    label: "Teams Assigned",
  },
];

const extractProjects = (response) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) {
    return {
      items: data,
      total: data.length,
    };
  }

  const items =
    data?.items ||
    data?.projects ||
    data?.data?.items ||
    data?.data?.projects ||
    data?.data ||
    [];

  return {
    items: Array.isArray(items) ? items : [],
    total:
      data?.total ??
      data?.total_items ??
      data?.data?.total ??
      data?.data?.total_items ??
      (Array.isArray(items) ? items.length : 0),
  };
};

export default function ManagerProjects() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);

  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [assignmentFilter, setAssignmentFilter] = useState("all");

  const [assignmentCounts, setAssignmentCounts] = useState({
    all: 0,
    pending: 0,
    assigned: 0,
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [savingProgress, setSavingProgress] = useState(false);

  const getErrorMessage = (err, fallback = "Something went wrong.") => {
    const detail = err?.response?.data?.detail;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (typeof item === "string") return item;

          const location = Array.isArray(item.loc) ? item.loc.join(" → ") : "";

          return location
            ? `${location}: ${item.msg || "Invalid value"}`
            : item.msg || "Invalid value";
        })
        .join(". ");
    }

    return err?.response?.data?.message || err?.message || fallback;
  };

  // -------------------------------------
  // Fetch Projects + Assignment Counts
  // -------------------------------------

  const fetchProjects = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const commonParams = {
          status: filters.status || undefined,
          priority: filters.priority || undefined,
        };

        const activeParams = {
          ...commonParams,
          assignment_status:
            assignmentFilter === "all" ? undefined : assignmentFilter,
          skip: (currentPage - 1) * PAGE_SIZE,
          limit: PAGE_SIZE,
        };

        const countParams = {
          ...commonParams,
          skip: 0,
          limit: 1,
        };

        const [
          activeResponse,
          allCountResponse,
          pendingCountResponse,
          assignedCountResponse,
        ] = await Promise.all([
          managerProjectService.getProjects(activeParams),

          assignmentFilter === "all"
            ? managerProjectService.getProjects(countParams)
            : managerProjectService.getProjects(countParams),

          managerProjectService.getProjects({
            ...countParams,
            assignment_status: "pending",
          }),

          managerProjectService.getProjects({
            ...countParams,
            assignment_status: "assigned",
          }),
        ]);

        const activeResult = extractProjects(activeResponse);
        const allCountResult = extractProjects(allCountResponse);
        const pendingCountResult = extractProjects(pendingCountResponse);
        const assignedCountResult = extractProjects(assignedCountResponse);

        setProjects(activeResult.items);
        setTotalItems(activeResult.total);

        setAssignmentCounts({
          all: allCountResult.total,
          pending: pendingCountResult.total,
          assigned: assignedCountResult.total,
        });
      } catch (err) {
        console.error("Manager projects error:", err);

        setError(
          err?.response?.data?.detail ||
            err?.response?.data?.message ||
            "Unable to load projects. Please try again.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters.status, filters.priority, assignmentFilter, currentPage],
  );

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // -------------------------------------
  // Filters
  // -------------------------------------

  const handleFilterChange = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setCurrentPage(1);
  };

  const handleAssignmentChange = (value) => {
    setAssignmentFilter(value);
    setCurrentPage(1);
  };

  // -------------------------------------
  // View Project Details
  // -------------------------------------

  const handleViewProject = async (project) => {
    const projectId = project.id || project._id;

    if (!projectId) {
      setSelectedProject(project);
      return;
    }

    try {
      const response = await managerProjectService.getProjectById(projectId);

      const data = response?.data ?? response;

      setSelectedProject(data?.project || data);
    } catch (err) {
      console.error("Project details error:", err);

      setSelectedProject(project);
    }
  };

  // -------------------------------------
  // Save Project Progress
  // -------------------------------------

  const handleSaveProgress = async (projectId, progress) => {
    try {
      setSavingProgress(true);

      await managerProjectService.updateProjectProgress(projectId, progress);

      setSelectedProject((previous) =>
        previous ? { ...previous, progress } : previous,
      );

      setProjects((previous) =>
        previous.map((project) => {
          const id = project.id || project._id;

          return id === projectId ? { ...project, progress } : project;
        }),
      );
    } catch (err) {
      console.error("Progress update error:", err);

      window.alert(
        err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "Unable to update project progress.",
      );
    } finally {
      setSavingProgress(false);
    }
  };

  // -------------------------------------
  // After Teams Are Assigned
  // -------------------------------------

  const handleTeamsAssigned = async (updatedProjectOrTeamIds) => {
    setSelectedProject((previous) => {
      if (!previous) return previous;

      if (Array.isArray(updatedProjectOrTeamIds)) {
        return {
          ...previous,
          team_ids: updatedProjectOrTeamIds,
        };
      }

      if (
        updatedProjectOrTeamIds &&
        typeof updatedProjectOrTeamIds === "object"
      ) {
        return {
          ...previous,
          ...updatedProjectOrTeamIds,
        };
      }

      return previous;
    });

    await fetchProjects(true);
  };

  // -------------------------------------
  // Pagination
  // -------------------------------------

  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  // Search remains client-side on the current server page.
  const normalizedSearch = filters.search.trim().toLowerCase();

  const visibleProjects = normalizedSearch
    ? projects.filter((project) => {
        const name = String(project.name || project.title || "").toLowerCase();

        const code = String(
          project.project_code || project.code || "",
        ).toLowerCase();

        return (
          name.includes(normalizedSearch) || code.includes(normalizedSearch)
        );
      })
    : projects;

  // -------------------------------------
  // Header Actions
  // -------------------------------------

  const headerActions = (
    <Button
      variant="secondary"
      onClick={() => fetchProjects(true)}
      loading={refreshing}
      disabled={refreshing}
    >
      <RefreshCw size={16} />
      Refresh
    </Button>
  );

  // -------------------------------------
  // UI
  // -------------------------------------

  return (
    <div className="space-y-7">
      <PageHeader
        title="My Projects"
        description="View assigned projects, monitor progress, and manage team allocation."
        icon={FolderKanban}
        actions={headerActions}
      />

      <ManagerProjectStats projects={projects} total={totalItems} />

      {/* Assignment Tabs */}
      <div className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-2">
        <div className="flex flex-wrap gap-2">
          {ASSIGNMENT_TABS.map((tab) => {
            const isActive = assignmentFilter === tab.id;
            const count = assignmentCounts[tab.id] ?? 0;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleAssignmentChange(tab.id)}
                className={`
                  inline-flex items-center gap-2 rounded-xl px-4 py-3
                  text-sm font-semibold transition-all duration-200
                  ${
                    isActive
                      ? "bg-[var(--tf-primary)] text-white shadow-sm"
                      : "text-[var(--tf-text-secondary)] hover:bg-[var(--tf-bg)] hover:text-[var(--tf-text)]"
                  }
                `}
              >
                <span>{tab.label}</span>

                <span
                  className={`
                    min-w-7 rounded-lg px-2 py-0.5 text-xs font-bold
                    ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-[var(--tf-bg)] text-[var(--tf-text-secondary)]"
                    }
                  `}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ManagerProjectFilters
        values={filters}
        onChange={handleFilterChange}
        onReset={handleReset}
      />
      <ManagerProjectAnalytics projects={projects} loading={loading} />
      <ManagerProjectTable
        projects={visibleProjects}
        loading={loading}
        error={error}
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={PAGE_SIZE}
        totalItems={totalItems}
        onPageChange={setCurrentPage}
        onRetry={() => fetchProjects()}
        onView={handleViewProject}
      />

      {selectedProject && (
        <ManagerProjectDetails
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onSaveProgress={handleSaveProgress}
          onTeamsAssigned={handleTeamsAssigned}
          saving={savingProgress}
        />
      )}
    </div>
  );
}
