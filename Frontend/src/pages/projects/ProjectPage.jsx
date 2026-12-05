import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  FolderKanban,
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  X,
} from "lucide-react";

import Button from "../../components/ui/Button";
import PageHeader from "../../components/common/PageHeader";

import ProjectStats from "../../components/projects/ProjectStats";
import ProjectFilters from "../../components/projects/ProjectFilters";
import ProjectTable from "../../components/projects/ProjectTable";
import ProjectDetails from "../../components/projects/ProjectDetails";
import ProjectFormModal from "../../components/projects/ProjectFormModal";
import ProjectStatusModal from "../../components/projects/ProjectStatusModal";
import ProjectTeamsModal from "../../components/projects/ProjectTeamsModal";

import projectService from "../../services/projectService";
import api from "../../services/api";

// --------------------------------------------------
// Constants
// --------------------------------------------------

const PAGE_SIZE = 10;

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const getStoredUser = () => {
  try {
    const stored = localStorage.getItem("teamflow-auth");

    if (!stored) return null;

    const parsed = JSON.parse(stored);

    return parsed?.state?.user || null;
  } catch (error) {
    console.error("Unable to read stored user:", error);
    return null;
  }
};

const unwrapResponse = (response) => {
  return response?.data ?? response;
};

const extractList = (response) => {
  const result = unwrapResponse(response);

  if (Array.isArray(result)) return result;

  if (Array.isArray(result?.items)) return result.items;
  if (Array.isArray(result?.data?.items)) return result.data.items;
  if (Array.isArray(result?.results)) return result.results;
  if (Array.isArray(result?.users)) return result.users;
  if (Array.isArray(result?.teams)) return result.teams;
  if (Array.isArray(result?.skills)) return result.skills;

  return [];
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

const getProjectId = (project) => {
  return project?.id || project?._id || "";
};

// --------------------------------------------------
// Project Page
// --------------------------------------------------

const ProjectPage = () => {
  // -----------------------------------------------
  // User and permissions
  // -----------------------------------------------

  const [currentUser] = useState(() => getStoredUser());

  const userRole = currentUser?.role;

  const canManage =
    userRole === "admin" || userRole === "team_manager";

  const isAdmin = userRole === "admin";

  // -----------------------------------------------
  // Main data
  // -----------------------------------------------

  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [managers, setManagers] = useState([]);
  const [skills, setSkills] = useState([]);

  // -----------------------------------------------
  // Loading and messages
  // -----------------------------------------------

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // -----------------------------------------------
  // Filters and pagination
  // -----------------------------------------------

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    priority: "",
    team_id: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / PAGE_SIZE)
  );

  // -----------------------------------------------
  // Selected project and modal states
  // -----------------------------------------------

  const [selectedProject, setSelectedProject] = useState(null);

  const [showDetails, setShowDetails] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showTeamsModal, setShowTeamsModal] = useState(false);

  // True only when the full-page details view is open
  const isDetailsView = showDetails && Boolean(selectedProject);

  // -----------------------------------------------
  // Skill matching
  // -----------------------------------------------

  const [skillMatching, setSkillMatching] = useState(null);
  const [skillMatchingLoading, setSkillMatchingLoading] = useState(false);

  // -----------------------------------------------
  // Request tracking
  // -----------------------------------------------

  const projectRequestRef = useRef(0);

  // -----------------------------------------------
  // Load Projects
  // -----------------------------------------------

  const loadProjects = useCallback(
    async (page = currentPage) => {
      const requestId = ++projectRequestRef.current;

      try {
        setLoading(true);
        setError("");

        const params = {
          status: filters.status || undefined,
          priority: filters.priority || undefined,
          team_id: filters.team_id || undefined,
          skip: (page - 1) * PAGE_SIZE,
          limit: PAGE_SIZE,
        };

        const response = await projectService.getProjects(params);
        const result = unwrapResponse(response);

        const projectList = Array.isArray(result)
          ? result
          : result?.items || result?.data?.items || [];

        if (requestId !== projectRequestRef.current) return;

        setProjects(projectList);

        setTotalItems(
          result?.total ??
          result?.data?.total ??
          projectList.length
        );
      } catch (err) {
        if (requestId !== projectRequestRef.current) return;

        console.error("Load projects error:", err);

        setError(
          getErrorMessage(err, "Unable to load projects.")
        );

        setProjects([]);
        setTotalItems(0);
      } finally {
        if (requestId === projectRequestRef.current) {
          setLoading(false);
        }
      }
    },
    [
      currentPage,
      filters.status,
      filters.priority,
      filters.team_id,
    ]
  );

  // -----------------------------------------------
  // Load Supporting Data
  // -----------------------------------------------

  const loadSupportingData = useCallback(async () => {
    const requests = [
      api.get("/teams/", {
        params: { limit: 100 },
      }),

      api.get("/skills/", {
        params: { limit: 100 },
      }),
    ];

    if (isAdmin) {
      requests.push(
        api.get("/users/", {
          params: {
            role: "team_manager",
            limit: 100,
          },
        })
      );
    }

    const results = await Promise.allSettled(requests);

    if (results[0]?.status === "fulfilled") {
      setTeams(extractList(results[0].value));
    }

    if (results[1]?.status === "fulfilled") {
      setSkills(extractList(results[1].value));
    }

    if (isAdmin && results[2]?.status === "fulfilled") {
      setManagers(extractList(results[2].value));
    }

    results.forEach((result, index) => {
      if (result.status === "rejected") {
        console.error(
          `Supporting data request ${index + 1} failed:`,
          result.reason
        );
      }
    });
  }, [isAdmin]);

  // -----------------------------------------------
  // Initial and filter-based loading
  // -----------------------------------------------

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    loadSupportingData();
  }, [loadSupportingData]);

  // -----------------------------------------------
  // Filter handlers
  // -----------------------------------------------

  const handleFilterChange = (key, value) => {
    setFilters((previous) => {
      if (typeof key === "object" && key !== null) {
        return {
          ...previous,
          ...key,
        };
      }

      return {
        ...previous,
        [key]: value,
      };
    });

    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilters({
      search: "",
      status: "",
      priority: "",
      team_id: "",
    });

    setCurrentPage(1);
  };

  // -----------------------------------------------
  // Local search
  // -----------------------------------------------

  const filteredProjects = projects.filter((project) => {
    const search = filters.search.trim().toLowerCase();

    if (!search) return true;

    return (
      project.name?.toLowerCase().includes(search) ||
      project.description?.toLowerCase().includes(search)
    );
  });

  // -----------------------------------------------
  // Project statistics
  // -----------------------------------------------

  const stats = {
    totalProjects: totalItems,

    inProgress: projects.filter(
      (project) => project.status === "in_progress"
    ).length,

    completed: projects.filter(
      (project) => project.status === "completed"
    ).length,

    overdue: projects.filter(
      (project) => project.is_overdue
    ).length,
  };

  // -----------------------------------------------
  // Refresh
  // -----------------------------------------------

  const handleRefresh = async () => {
    setError("");
    setSuccessMessage("");

    await Promise.all([
      loadProjects(currentPage),
      loadSupportingData(),
    ]);
  };

  // -----------------------------------------------
  // Back to Projects
  // -----------------------------------------------

  const handleBack = () => {
    setShowDetails(false);
    setSelectedProject(null);
    setSkillMatching(null);
    setSkillMatchingLoading(false);
  };

  // -----------------------------------------------
  // Open Create Modal
  // -----------------------------------------------

  const handleCreate = () => {
    setError("");
    setSuccessMessage("");
    setSelectedProject(null);
    setShowForm(true);
  };

  // -----------------------------------------------
  // Open Edit Modal
  // -----------------------------------------------

  const handleEdit = (project) => {
    setSelectedProject(project);
    setShowDetails(false);
    setShowForm(true);
  };

  // -----------------------------------------------
  // Create / Update Project
  // -----------------------------------------------

  const handleSaveProject = async (payload) => {
    if (saving) return;

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      if (selectedProject) {
        const projectId = getProjectId(selectedProject);

        await projectService.updateProject(
          projectId,
          payload
        );

        setSuccessMessage("Project updated successfully.");
      } else {
        await projectService.createProject(payload);

        setSuccessMessage("Project created successfully.");
      }

      setShowForm(false);
      setShowDetails(false);
      setSelectedProject(null);
      setSkillMatching(null);

      setCurrentPage(1);

      await loadProjects(1);
    } catch (err) {
      console.error("Save project error:", err);

      setError(
        getErrorMessage(err, "Unable to save project.")
      );
    } finally {
      setSaving(false);
    }
  };

  // -----------------------------------------------
  // View Project Details
  // -----------------------------------------------

  const handleView = async (project) => {
    try {
      setError("");
      setSuccessMessage("");
      setSkillMatching(null);
      setSkillMatchingLoading(false);

      const projectId = getProjectId(project);

      const response = await projectService.getProjectById(
        projectId
      );

      const result = unwrapResponse(response);

      setSelectedProject(result);
      setShowDetails(true);

      // Start the details page from the top
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error("Project details error:", err);

      setError(
        getErrorMessage(err, "Unable to load project details.")
      );
    }
  };

  // -----------------------------------------------
  // Open Status Modal
  // -----------------------------------------------

  const handleOpenStatusModal = (project) => {
    setError("");
    setSuccessMessage("");
    setSelectedProject(project);
    setShowStatusModal(true);
  };

  // -----------------------------------------------
  // Update Project Status and Progress
  // -----------------------------------------------

  const handleUpdateStatus = async (payload) => {
    if (!selectedProject || saving) return;

    const projectId = getProjectId(selectedProject);

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      await projectService.updateProjectStatus(
        projectId,
        payload.status
      );

      await projectService.updateProjectProgress(
        projectId,
        payload.progress
      );

      await loadProjects(currentPage);

      if (showDetails) {
        const updatedProject =
          await projectService.getProjectById(projectId);

        setSelectedProject(unwrapResponse(updatedProject));
      }

      setShowStatusModal(false);

      setSuccessMessage(
        "Project status and progress updated successfully."
      );
    } catch (err) {
      console.error("Update project status error:", err);
      console.error("Backend response:", err?.response?.data);

      setError(
        getErrorMessage(
          err,
          "Unable to update project status."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  // -----------------------------------------------
  // Open Team Management Modal
  // -----------------------------------------------

  const handleManageTeams = (project) => {
    setError("");
    setSuccessMessage("");
    setSelectedProject(project);
    setShowTeamsModal(true);
  };

  // -----------------------------------------------
  // Update Project Teams
  // -----------------------------------------------

  const handleUpdateTeams = async (payload) => {
    if (!selectedProject || saving) return;

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      const projectId = getProjectId(selectedProject);

      await projectService.updateProjectTeams(
        projectId,
        payload.team_ids
      );

      setSuccessMessage("Project teams updated successfully.");

      setShowTeamsModal(false);
      setSkillMatching(null);

      await loadProjects(currentPage);

      const response =
        await projectService.getProjectById(projectId);

      setSelectedProject(unwrapResponse(response));
    } catch (err) {
      console.error("Update project teams error:", err);

      setError(
        getErrorMessage(
          err,
          "Unable to update project teams."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  // -----------------------------------------------
  // Delete Project
  // -----------------------------------------------

  const handleDelete = async (project) => {
    if (saving) return;

    const projectId = getProjectId(project);

    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      await projectService.deleteProject(projectId);

      setSuccessMessage("Project deleted successfully.");

      if (getProjectId(selectedProject) === projectId) {
        setSelectedProject(null);
        setShowDetails(false);
        setSkillMatching(null);
      }

      if (projects.length === 1 && currentPage > 1) {
        setCurrentPage((previous) => previous - 1);
      } else {
        await loadProjects(currentPage);
      }
    } catch (err) {
      console.error("Delete project error:", err);

      setError(
        getErrorMessage(err, "Unable to delete project.")
      );
    } finally {
      setSaving(false);
    }
  };

  // -----------------------------------------------
  // Load Skill Matching
  // -----------------------------------------------

  const handleLoadSkillMatching = async (project) => {
    try {
      setSkillMatchingLoading(true);
      setSkillMatching(null);
      setError("");

      const projectId = getProjectId(project);

      const response = await projectService.getSkillMatching(
        projectId
      );

      setSkillMatching(unwrapResponse(response));
    } catch (err) {
      console.error("Skill matching error:", err);

      setError(
        getErrorMessage(
          err,
          "Unable to load skill matching information."
        )
      );
    } finally {
      setSkillMatchingLoading(false);
    }
  };

  // -----------------------------------------------
  // Render
  // -----------------------------------------------

  return (
    <div className="space-y-6">
      {/* Page Header (list view only) */}

      {!isDetailsView && (
        <PageHeader
          title="Projects"
          description="Manage projects, teams, deadlines and progress."
          icon={FolderKanban}
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleRefresh}
                disabled={loading || saving}
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </Button>

              {canManage && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleCreate}
                  disabled={saving}
                >
                  <Plus size={17} />
                  Create Project
                </Button>
              )}
            </>
          }
        />
      )}

      {/* Error Message */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[var(--tf-danger)]/20 bg-[var(--tf-danger)]/5 p-4"
        >
          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0 text-[var(--tf-danger)]"
          />

          <p className="flex-1 text-sm font-medium text-[var(--tf-danger)]">
            {error}
          </p>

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

      {/* Success Message */}

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-[var(--tf-success)]/20 bg-[var(--tf-success)]/5 p-4"
        >
          <CheckCircle2
            size={19}
            className="mt-0.5 shrink-0 text-[var(--tf-success)]"
          />

          <p className="flex-1 text-sm font-medium text-[var(--tf-success)]">
            {successMessage}
          </p>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </Button>
        </div>
      )}

      {/* Full-page Project Details  /  Project List */}

      {isDetailsView ? (
        <ProjectDetails
          project={selectedProject}
          onBack={handleBack}
          onEdit={handleEdit}
          onManageTeams={handleManageTeams}
          onUpdateStatus={handleOpenStatusModal}
          onLoadSkillMatching={handleLoadSkillMatching}
          skillMatching={skillMatching}
          skillMatchingLoading={skillMatchingLoading}
          canManage={canManage}
          managers={managers}
          skills={skills}
          currentUser={currentUser}
          showHeader
        />
      ) : (
        <>
          {/* Statistics */}

          <ProjectStats stats={stats} />

          {/* Filters */}

          <ProjectFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
            teams={teams}
          />

          {/* Projects Table */}

          <ProjectTable
            projects={filteredProjects}
            loading={loading}
            error={error}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={PAGE_SIZE}
            totalItems={totalItems}
            onPageChange={setCurrentPage}
            onRetry={() => loadProjects()}
            onView={handleView}
            onEdit={canManage ? handleEdit : undefined}
            onManageTeams={
              canManage ? handleManageTeams : undefined
            }
            onUpdateStatus={
              canManage ? handleOpenStatusModal : undefined
            }
            onDelete={canManage ? handleDelete : undefined}
          />
        </>
      )}

      {/* Create / Edit Project Modal */}

      <ProjectFormModal
        isOpen={showForm}
        onClose={() => {
          if (saving) return;

          setShowForm(false);
          setSelectedProject(null);
        }}
        onSubmit={handleSaveProject}
        project={selectedProject}
        managers={managers}
        teams={teams}
        skills={skills}
        loading={saving}
        currentUser={currentUser}
      />

      {/* Project Status Modal */}

      <ProjectStatusModal
        isOpen={showStatusModal}
        onClose={() => {
          if (!saving) setShowStatusModal(false);
        }}
        onSubmit={handleUpdateStatus}
        project={selectedProject}
        loading={saving}
      />

      {/* Project Teams Modal */}

      <ProjectTeamsModal
        isOpen={showTeamsModal}
        onClose={() => {
          if (!saving) setShowTeamsModal(false);
        }}
        onSubmit={handleUpdateTeams}
        project={selectedProject}
        teams={teams}
        loading={saving}
      />
    </div>
  );
};

export default ProjectPage;