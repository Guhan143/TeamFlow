
import { useCallback, useEffect, useMemo, useState } from "react";
import { Layers, Plus, RefreshCw } from "lucide-react";

// Shared components
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";

// Allocation components
import AllocationStats from "../../components/allocations/AllocationStats";
import AllocationFilters from "../../components/allocations/AllocationFilters";
import AllocationTable from "../../components/allocations/AllocationTable";
import AllocationDetails from "../../components/allocations/AllocationDetails";
import AllocationFormModal from "../../components/allocations/AllocationFormModal";
import AllocationReleaseModal from "../../components/allocations/AllocationReleaseModal";

// Services
import {
  getAllocations,
  createAllocation,
  releaseAllocation,
} from "../../services/allocationService";

import projectService from "../../services/projectService";
import { getTeams } from "../../services/teamService";
import { usersService } from "../../services/usersService";
import resourceRequestService from "../../services/resourceRequestService";
import { getSkills } from "../../services/skillService";

// Store
import { useAuthStore } from "../../stores/authStore";

// -----------------------------------------
// Normalize API Response
// -----------------------------------------

const normalizeList = (response, key) => {
  if (Array.isArray(response)) return response;

  const candidates = [
    response?.[key],
    response?.items,
    response?.data?.[key],
    response?.data?.items,
    response?.data,
  ];

  return candidates.find(Array.isArray) || [];
};

// -----------------------------------------
// Helpers
// -----------------------------------------

const getId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value.id || value._id || "");
  }

  return String(value);
};

const getStatus = (value) =>
  String(value || "").trim().toLowerCase();

const findById = (items = [], id) => {
  const targetId = getId(id);

  if (!targetId || !Array.isArray(items)) return null;

  return (
    items.find((item) => getId(item) === targetId) || null
  );
};

const getProjectName = (project) =>
  project?.name ||
  project?.project_name ||
  project?.title ||
  "";

const getTeamName = (team) =>
  team?.name ||
  team?.team_name ||
  "";

const getMemberName = (member) =>
  member?.full_name ||
  member?.name ||
  member?.username ||
  member?.email ||
  "";

// -----------------------------------------
// Error Message
// -----------------------------------------

const getErrorMessage = (err, fallback) => {
  const detail =
    err?.response?.data?.detail ||
    err?.response?.data?.message;

  return typeof detail === "string" && detail.trim()
    ? detail
    : fallback;
};

// -----------------------------------------
// Page
// -----------------------------------------

export default function AllocationPage() {
  // -----------------------------------------
  // Authentication
  // -----------------------------------------

  const user = useAuthStore((state) => state.user);

  const role = String(user?.role || "").toLowerCase();

  const canManage = ["admin", "team_manager"].includes(role);

  // -----------------------------------------
  // Main Data
  // -----------------------------------------

  const [allocations, setAllocations] = useState([]);
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [resourceRequests, setResourceRequests] = useState([]);
  const [skills, setSkills] = useState([]);

  // -----------------------------------------
  // Filters
  // -----------------------------------------

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  // -----------------------------------------
  // Loading
  // -----------------------------------------

  const [loading, setLoading] = useState(true);
  const [formDataLoading, setFormDataLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [releasing, setReleasing] = useState(false);

  // -----------------------------------------
  // Notifications
  // -----------------------------------------

  const [error, setError] = useState("");
  const [allocationError, setAllocationError] = useState("");
  const [success, setSuccess] = useState("");

  // -----------------------------------------
  // Modal States
  // -----------------------------------------

  const [showForm, setShowForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showRelease, setShowRelease] = useState(false);

  const [selectedAllocation, setSelectedAllocation] = useState(null);

  // -----------------------------------------
  // Fetch Allocations
  // -----------------------------------------

  const fetchAllocations = useCallback(async () => {
    try {
      setLoading(true);
      setAllocationError("");

      const response = await getAllocations({
        skip: 0,
        limit: 100,
      });

      setAllocations(
        normalizeList(response, "allocations")
      );
    } catch (err) {
      console.error("Allocation fetch error:", err);

      setAllocationError(
        getErrorMessage(
          err,
          "Failed to load allocation records."
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // -----------------------------------------
  // Fetch Form Data
  // -----------------------------------------

  const fetchFormData = useCallback(async () => {
    if (!canManage) return;

    try {
      setFormDataLoading(true);
      setError("");

      const [
        projectResponse,
        teamResponse,
        userResponse,
        requestResponse,
        skillResponse,
      ] = await Promise.all([
        projectService.getProjects({
          skip: 0,
          limit: 100,
        }),

        getTeams({
          skip: 0,
          limit: 100,
          is_active: true,
        }),

        usersService.getUsers({
          role: "member",
          is_active: true,
          skip: 0,
          limit: 100,
        }),

        resourceRequestService.getResourceRequests({
          skip: 0,
          limit: 100,
        }),

        getSkills({
          is_active: true,
          skip: 0,
          limit: 100,
        }),
      ]);

      const projectList = normalizeList(
        projectResponse,
        "projects"
      );

      const teamList = normalizeList(
        teamResponse,
        "teams"
      );

      const userList = normalizeList(
        userResponse,
        "users"
      );

      const requestList = normalizeList(
        requestResponse,
        "requests"
      );

      const skillList = normalizeList(
        skillResponse,
        "skills"
      );

      setProjects(projectList);
      setTeams(teamList);
      setUsers(userList);
      setSkills(skillList);

      // Only approved requests can be allocated.
      setResourceRequests(
        requestList.filter(
          (request) =>
            getStatus(request.status) === "approved"
        )
      );
    } catch (err) {
      console.error("Allocation form data error:", err);

      setError(
        getErrorMessage(
          err,
          "Failed to load allocation form data."
        )
      );
    } finally {
      setFormDataLoading(false);
    }
  }, [canManage]);

  // -----------------------------------------
  // Initial Loading
  // -----------------------------------------

  useEffect(() => {
    fetchAllocations();
    fetchFormData();
  }, [fetchAllocations, fetchFormData]);

  // -----------------------------------------
  // Filter Allocations
  // -----------------------------------------

  const filteredAllocations = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return allocations.filter((item) => {
      // Project lookup
      const project =
        typeof item.project_id === "object" &&
        item.project_id !== null
          ? item.project_id
          : findById(projects, item.project_id);

      // Team lookup
      const team =
        typeof item.team_id === "object" &&
        item.team_id !== null
          ? item.team_id
          : findById(teams, item.team_id);

      // Member lookup
      const memberIds = Array.isArray(item.member_ids)
        ? item.member_ids
        : [];

      const memberNames = memberIds
        .map((memberReference) => {
          const member =
            typeof memberReference === "object" &&
            memberReference !== null
              ? memberReference
              : findById(users, memberReference);

          return getMemberName(member);
        })
        .join(" ");

      // Searchable values
      const searchableValues = [
        item.allocation_number,
        getProjectName(project),
        getTeamName(team),
        memberNames,
      ];

      const matchesSearch =
        !searchValue ||
        searchableValues.some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(searchValue)
        );

      // Empty status means all statuses.
      const matchesStatus =
        !status || getStatus(item.status) === status;

      return matchesSearch && matchesStatus;
    });
  }, [
    allocations,
    projects,
    teams,
    users,
    search,
    status,
  ]);

  // -----------------------------------------
  // Create Allocation
  // -----------------------------------------

  const handleCreate = async (formData) => {
    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await createAllocation(formData);

      setShowForm(false);

      setSuccess("Allocation created successfully.");

      await Promise.all([
        fetchAllocations(),
        fetchFormData(),
      ]);
    } catch (err) {
      console.error("Create allocation error:", err);

      // The form modal can display this error.
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  // -----------------------------------------
  // Release Allocation
  // -----------------------------------------

  const handleRelease = async () => {
    if (!selectedAllocation || !canManage || releasing) {
      return;
    }

    const allocationId = getId(selectedAllocation);

    if (!allocationId) {
      setError("Invalid allocation ID.");
      return;
    }

    if (getStatus(selectedAllocation.status) !== "active") {
      setError("Only active allocations can be released.");
      return;
    }

    try {
      setReleasing(true);
      setError("");
      setSuccess("");

      await releaseAllocation(allocationId);

      setShowRelease(false);
      setSelectedAllocation(null);

      setSuccess("Allocation released successfully.");

      await fetchAllocations();
    } catch (err) {
      console.error("Release allocation error:", err);

      setError(
        getErrorMessage(
          err,
          "Failed to release allocation."
        )
      );
    } finally {
      setReleasing(false);
    }
  };

  // -----------------------------------------
  // Open Details
  // -----------------------------------------

  const openDetails = (allocation) => {
    setSelectedAllocation(allocation);
    setShowDetails(true);
  };

  // -----------------------------------------
  // Close Details
  // -----------------------------------------

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedAllocation(null);
  };

  // -----------------------------------------
  // Open Release
  // -----------------------------------------

  const openRelease = (allocation) => {
    if (!canManage || getStatus(allocation?.status) !== "active") {
      return;
    }

    setError("");
    setSelectedAllocation(allocation);
    setShowRelease(true);
  };

  // -----------------------------------------
  // Close Release
  // -----------------------------------------

  const closeRelease = () => {
    if (releasing) return;

    setShowRelease(false);
    setSelectedAllocation(null);
  };

  // -----------------------------------------
  // Reset Filters
  // -----------------------------------------

  const resetFilters = () => {
    setSearch("");
    setStatus("");
  };

  // -----------------------------------------
  // Auto Dismiss Notifications
  // -----------------------------------------

  useEffect(() => {
    if (!success && !error) return;

    const timer = window.setTimeout(() => {
      setSuccess("");
      setError("");
    }, 4000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [success, error]);

  // -----------------------------------------
  // Refresh
  // -----------------------------------------

  const handleRefresh = async () => {
    setError("");
    setSuccess("");

    await Promise.all([
      fetchAllocations(),
      ...(canManage ? [fetchFormData()] : []),
    ]);
  };

  // -----------------------------------------
  // Open Create Modal
  // -----------------------------------------

  const openCreateModal = () => {
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // -----------------------------------------
  // Render
  // -----------------------------------------

  return (
    <div className="w-full min-w-0 space-y-6">

      {/* Header */}

      <PageHeader
        title="Resource Allocations"
        description="Manage project resource allocations and track assigned team members."
        icon={Layers}
        actions={
          <>
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={loading || formDataLoading}
            >
              <RefreshCw
                size={16}
                className={`mr-2 ${
                  loading || formDataLoading
                    ? "animate-spin"
                    : ""
                }`}
              />

              Refresh
            </Button>

            {canManage && (
              <Button
                variant="primary"
                onClick={openCreateModal}
                disabled={formDataLoading}
              >
                <Plus size={16} className="mr-2" />
                Create Allocation
              </Button>
            )}
          </>
        }
      />

      {/* Success Notification */}

      {success && (
        <div
          role="status"
          className="rounded-lg border px-4 py-3 text-sm"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--tf-success) 10%, var(--tf-surface))",
            borderColor:
              "color-mix(in srgb, var(--tf-success) 25%, var(--tf-border))",
            color: "var(--tf-success)",
          }}
        >
          {success}
        </div>
      )}

      {/* General Error */}

      {error && (
        <div
          role="alert"
          className="rounded-lg border px-4 py-3 text-sm"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--tf-danger) 10%, var(--tf-surface))",
            borderColor:
              "color-mix(in srgb, var(--tf-danger) 25%, var(--tf-border))",
            color: "var(--tf-danger)",
          }}
        >
          {error}
        </div>
      )}

      {/* Statistics */}

      <AllocationStats allocations={allocations} />

      {/* Filters */}

      <Card>
        <AllocationFilters
          search={search}
          setSearch={setSearch}
          status={status}
          setStatus={setStatus}
          onReset={resetFilters}
        />
      </Card>

      {/* Allocation Table */}

      <AllocationTable
        allocations={filteredAllocations}
        projects={projects}
        teams={teams}
        loading={loading}
        error={allocationError}
        onRetry={fetchAllocations}
        onView={openDetails}
        onRelease={openRelease}
        canManage={canManage}
      />

      {/* Create Allocation Modal */}

      {canManage && (
        <AllocationFormModal
          open={showForm}
          onClose={() => {
            if (!submitting) {
              setShowForm(false);
            }
          }}
          onSubmit={handleCreate}
          projects={projects}
          teams={teams}
          users={users}
          resourceRequests={resourceRequests}
          skills={skills}
          loading={submitting || formDataLoading}
        />
      )}

      {/* Allocation Details Drawer */}

      <AllocationDetails
        open={showDetails}
        allocation={selectedAllocation}
        users={users}
        projects={projects}
        teams={teams}
        resourceRequests={resourceRequests}
        skills={skills}
        onClose={closeDetails}
      />

      {/* Release Confirmation Modal */}

      {canManage && (
        <AllocationReleaseModal
          open={showRelease}
          allocation={selectedAllocation}
          onClose={closeRelease}
          onConfirm={handleRelease}
          loading={releasing}
        />
      )}

    </div>
  );
}
