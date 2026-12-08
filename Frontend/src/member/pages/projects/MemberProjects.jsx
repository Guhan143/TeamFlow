
import { useCallback, useEffect, useState } from "react";
import { FolderKanban, RefreshCw } from "lucide-react";

import PageHeader from "../../../components/common/PageHeader";
import Button from "../../../components/ui/Button";

import MemberProjectStats from "../../components/projects/MemberProjectStats";
import MemberProjectFilters from "../../components/projects/MemberProjectFilters";
import MemberProjectTable from "../../components/projects/MemberProjectTable";
import MemberProjectDetails from "../../components/projects/MemberProjectDetails";
import MemberProjectAnalytics from "../../components/projects/MemberProjectAnalytics";

import memberProjectService from "../../services/memberProjectService";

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

const getErrorMessage = (
  error,
  fallback = "Something went wrong."
) => {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;

        const location = Array.isArray(item.loc)
          ? item.loc.join(" → ")
          : "";

        return location
          ? `${location}: ${item.msg || "Invalid value"}`
          : item.msg || "Invalid value";
      })
      .join(". ");
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

export default function MemberProjects() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);

  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // -------------------------------------
  // FETCH MEMBER PROJECTS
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

        const response = await memberProjectService.getProjects({
          status: filters.status || undefined,
          priority: filters.priority || undefined,
          skip: (currentPage - 1) * PAGE_SIZE,
          limit: PAGE_SIZE,
        });

        const result = extractProjects(response);

        setProjects(result.items);
        setTotalItems(result.total);
      } catch (err) {
        console.error("Member projects error:", err);

        setError(
          getErrorMessage(
            err,
            "Unable to load your projects. Please try again."
          )
        );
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
  // FILTERS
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

    // Show the available row information immediately.
    setSelectedProject(project);

    try {
      const response =
        await memberProjectService.getProjectById(projectId);

      const data = response?.data ?? response;

      setSelectedProject(data?.project || data);
    } catch (err) {
      console.error("Member project details error:", err);

      // Keep the list information visible if details fail.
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

  // Search is client-side because the current
  // backend list endpoint does not support search.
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
        description="View your assigned projects, track progress, and check project deadlines."
        icon={FolderKanban}
        actions={headerActions}
      />

      {/* Project Statistics */}
      <MemberProjectStats
        projects={projects}
        total={totalItems}
      />

      {/* Filters */}
      <MemberProjectFilters
        values={filters}
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      {/* Project Analytics */}
      <MemberProjectAnalytics
        projects={projects}
        loading={loading}
      />

      {/* Project Table */}
      <MemberProjectTable
        projects={visibleProjects}
        loading={loading}
        error={error}
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={PAGE_SIZE}
        totalItems={
          normalizedSearch
            ? visibleProjects.length
            : totalItems
        }
        onPageChange={setCurrentPage}
        onRetry={() => fetchProjects()}
        onView={handleViewProject}
      />

      {/* Project Details Drawer */}
      {selectedProject && (
        <MemberProjectDetails
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
        />
      )}
    </div>
  );
}
