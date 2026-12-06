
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

// Allocation services
import {
  getAllocations,
  createAllocation,
  releaseAllocation,
} from "../../services/allocationService";

// Other services
import projectService from "../../services/projectService";
import { getTeams } from "../../services/teamService";
import { usersService } from "../../services/usersService";
import resourceRequestService from "../../services/resourceRequestService";
import { getSkills } from "../../services/skillService";

// Store
import { useAuthStore } from "../../stores/authStore";

// -----------------------------------------
// Normalize API response
// -----------------------------------------

const normalizeList = (response, key) => {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.[key])) return response[key];

  if (Array.isArray(response?.items)) return response.items;

  if (Array.isArray(response?.data?.[key])) {
    return response.data[key];
  }

  if (Array.isArray(response?.data?.items)) {
    return response.data.items;
  }

  if (Array.isArray(response?.data)) return response.data;

  return [];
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

const getProjectName = (project) =>
  project?.name || project?.project_name || project?.title || "";

const getTeamName = (team) => team?.name || team?.team_name || "";

const getMemberName = (member) =>
  member?.full_name ||
  member?.name ||
  member?.username ||
  member?.email ||
  "";

// -----------------------------------------
// Page
// -----------------------------------------

export default function AllocationPage() {
  // Authentication and permissions
  const user = useAuthStore((state) => state.user);
  const role = user?.role?.toLowerCase();

  const canManage = ["admin", "team_manager"].includes(role);

  // -----------------------------------------
  // Main data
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
  const [status, setStatus] = useState("all");

  // -----------------------------------------
  // Loading states
  // -----------------------------------------

  const [loading, setLoading] = useState(true);
  const [formDataLoading, setFormDataLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [releasing, setReleasing] = useState(false);

  // -----------------------------------------
  // Notifications
  // -----------------------------------------

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // -----------------------------------------
  // Modal states
  // -----------------------------------------

  const [showForm, setShowForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showRelease, setShowRelease] = useState(false);

  const [selectedAllocation, setSelectedAllocation] = useState(null);

  // -----------------------------------------
  // Fetch allocations
  // -----------------------------------------

  const fetchAllocations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllocations({
        skip: 0,
        limit: 100,
      });

      setAllocations(normalizeList(response, "allocations"));
    } catch (err) {
      console.error("Allocation fetch error:", err);

      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Failed to load allocation records."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // -----------------------------------------
  // Fetch form dropdown data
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

      // Normalize API responses
      const projectList = normalizeList(projectResponse, "projects");
      const teamList = normalizeList(teamResponse, "teams");
      const userList = normalizeList(userResponse, "users");
      const requestList = normalizeList(requestResponse, "requests");
      const skillList = normalizeList(skillResponse, "skills");

      // Update states
      setProjects(projectList);
      setTeams(teamList);
      setUsers(userList);
      setSkills(skillList);

      // Only approved requests can be allocated.
      setResourceRequests(
        requestList.filter(
          (request) => request.status?.toLowerCase() === "approved"
        )
      );

      console.log("Loaded allocation skills:", skillList);
    } catch (err) {
      console.error("Allocation form data error:", err);

      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Failed to load allocation form data."
      );
    } finally {
      setFormDataLoading(false);
    }
  }, [canManage]);

  // -----------------------------------------
  // Initial loading
  // -----------------------------------------

  useEffect(() => {
    fetchAllocations();
    fetchFormData();
  }, [fetchAllocations, fetchFormData]);

  // -----------------------------------------
  // Filter allocations
  // -----------------------------------------

  const filteredAllocations = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return allocations.filter((item) => {
      const project = projects.find(
        (entry) => getId(entry) === getId(item.project_id)
      );

      const team = teams.find(
        (entry) => getId(entry) === getId(item.team_id)
      );

      const memberNames = (item.member_ids || [])
        .map((memberId) => {
          const member = users.find(
            (entry) => getId(entry) === getId(memberId)
          );

          return getMemberName(member);
        })
        .join(" ");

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

      const matchesStatus =
        status === "all" || item.status?.toLowerCase() === status;

      return matchesSearch && matchesStatus;
    });
  }, [allocations, projects, teams, users, search, status]);

  // -----------------------------------------
  // Create allocation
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

      // Let the form display backend validation errors.
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  // -----------------------------------------
  // Release allocation
  // -----------------------------------------

  const handleRelease = async () => {
    if (!selectedAllocation) return;

    const allocationId =
      selectedAllocation.id || selectedAllocation._id;

    if (!allocationId) {
      setError("Invalid allocation ID.");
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
        err.response?.data?.detail ||
          err.response?.data?.message ||
          "Failed to release allocation."
      );
    } finally {
      setReleasing(false);
    }
  };

  // -----------------------------------------
  // Open allocation details
  // -----------------------------------------

  const openDetails = (allocation) => {
    setSelectedAllocation(allocation);
    setShowDetails(true);
  };

  // -----------------------------------------
  // Open release modal
  // -----------------------------------------

  const openRelease = (allocation) => {
    setSelectedAllocation(allocation);
    setShowRelease(true);
  };

  // -----------------------------------------
  // Reset filters
  // -----------------------------------------

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
  };

  // -----------------------------------------
  // Notification auto-dismiss
  // -----------------------------------------

  useEffect(() => {
    if (!success && !error) return;

    const timer = setTimeout(() => {
      setSuccess("");
      setError("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [success, error]);

  // -----------------------------------------
  // Refresh
  // -----------------------------------------

  const handleRefresh = async () => {
    await Promise.all([
      fetchAllocations(),
      ...(canManage ? [fetchFormData()] : []),
    ]);
  };

  // -----------------------------------------
  // Render
  // -----------------------------------------

  return (
    <div className="w-full min-w-0 space-y-6">
      {/* Page Header */}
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
                  loading || formDataLoading ? "animate-spin" : ""
                }`}
              />
              Refresh
            </Button>

            {canManage && (
              <Button
                variant="primary"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setShowForm(true);
                }}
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

      {/* Error Notification */}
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

      {/* Allocation Statistics */}
      <AllocationStats allocations={allocations} />

      {/* Filters */}
      <Card padding="md">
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

      {/* Allocation Details */}
      <AllocationDetails
        open={showDetails}
        allocation={selectedAllocation}
        users={users}
        projects={projects}
        teams={teams}
        resourceRequests={resourceRequests}
        onClose={() => {
          setShowDetails(false);
          setSelectedAllocation(null);
        }}
      />

      {/* Release Confirmation Modal */}
      {canManage && (
        <AllocationReleaseModal
          open={showRelease}
          allocation={selectedAllocation}
          onClose={() => {
            if (releasing) return;

            setShowRelease(false);
            setSelectedAllocation(null);
          }}
          onConfirm={handleRelease}
          loading={releasing}
        />
      )}
    </div>
  );
}
