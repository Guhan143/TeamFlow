import { useCallback, useEffect, useState } from "react";
import { FolderKanban, RefreshCw } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";

import TeamLeaderProjectStats from "../../components/projects/TeamLeaderProjectStats";
import TeamLeaderProjectFilters from "../../components/projects/TeamLeaderProjectFilters";
import TeamLeaderProjectAnalytics from "../../components/projects/TeamLeaderProjectAnalytics";
import TeamLeaderProjectTable from "../../components/projects/TeamLeaderProjectTable";
import TeamLeaderProjectDetails from "../../components/projects/TeamLeaderProjectDetails";

import teamLeaderProjectService from "../../services/teamLeaderProjectService";

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
  search: "",
  status: "",
  priority: "",
};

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

const getErrorMessage = (error) => {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) =>
        typeof item === "string"
          ? item
          : item.msg || "Invalid value"
      )
      .join(". ");
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    "Unable to load projects. Please try again."
  );
};

export default function TeamLeaderProjects() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);

  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // -------------------------------------
  // FETCH TEAM LEADER PROJECTS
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

        const params = {
          status: filters.status || undefined,
          priority: filters.priority || undefined,
          skip: (currentPage - 1) * PAGE_SIZE,
          limit: PAGE_SIZE,
        };

        const response =
          await teamLeaderProjectService.getProjects(params);

        const result = extractProjects(response);

        setProjects(result.items);
        setTotalItems(result.total);
      } catch (err) {
        console.error("Team Leader projects error:", err);

        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters.status, filters.priority, currentPage]
  );

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // -------------------------------------
  // FILTER HANDLERS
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

  // -------------------------------------
  // VIEW PROJECT DETAILS
  // -------------------------------------

  const handleViewProject = async (project) => {
    const projectId = project.id || project._id;

    if (!projectId) {
      setSelectedProject(project);
      return;
    }

    try {
      const response =
        await teamLeaderProjectService.getProjectById(projectId);

      const data = response?.data ?? response;

      setSelectedProject(data?.project || data);
    } catch (err) {
      console.error("Team Leader project details error:", err);

      // Fall back to the project already available in the table.
      setSelectedProject(project);
    }
  };

  // -------------------------------------
  // PAGINATION
  // -------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / PAGE_SIZE)
  );

  // Search is applied to the currently loaded server page.
  const normalizedSearch = filters.search.trim().toLowerCase();

  const visibleProjects = normalizedSearch
    ? projects.filter((project) => {
        const name = String(
          project.name ||
            project.title ||
            project.project_name ||
            ""
        ).toLowerCase();

        const code = String(
          project.project_code ||
            project.code ||
            ""
        ).toLowerCase();

        return (
          name.includes(normalizedSearch) ||
          code.includes(normalizedSearch)
        );
      })
    : projects;

  // -------------------------------------
  // HEADER ACTIONS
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
        description="View your team's assigned projects and monitor project progress."
        icon={FolderKanban}
        actions={headerActions}
      />

      {/* Project Statistics */}
      <TeamLeaderProjectStats
        projects={projects}
        total={totalItems}
      />

      {/* Filters */}
      <TeamLeaderProjectFilters
        values={filters}
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      {/* Project Analytics */}
      <TeamLeaderProjectAnalytics
        projects={projects}
        loading={loading}
      />

      {/* Projects Table */}
      <TeamLeaderProjectTable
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

      {/* Project Details */}
      {selectedProject && (
        <TeamLeaderProjectDetails
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
        />
      )}
    </div>
  );
}