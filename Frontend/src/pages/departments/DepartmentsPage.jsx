
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Building2,
  Plus,
  RefreshCw,
  Users,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import DataTable from "../../components/ui/DataTable/DataTable";
import KpiCard from "../../components/ui/KpiCard";
import Button from "../../components/ui/Button";
import LoadingState from "../../components/ui/LoadingState";

import DepartmentForm from "../../components/departments/DepartmentForm";
import DepartmentDetails from "../../components/departments/DepartmentDetails";
import DepartmentFilters from "../../components/departments/DepartmentFilters";

import getDepartmentColumns from "../../components/departments/DepartmentColumns";

import {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  updateDepartmentStatus,
  getDepartmentAssignableUsers,
  getApiErrorMessage,
} from "../../services/departmentService";

const PAGE_SIZE = 20;

export default function DepartmentsPage() {
  // ----------------------------------
  // STATE
  // ----------------------------------

  const [departments, setDepartments] = useState([]);

  const [managers, setManagers] = useState([]);
  const [teamLeaders, setTeamLeaders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [departmentDetails, setDepartmentDetails] = useState(null);

  const [filters, setFilters] = useState({
    search: "",
    is_active: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // ----------------------------------
  // LOAD ASSIGNABLE USERS
  // ----------------------------------

  const loadAssignableUsers = useCallback(async () => {
    const [managerResult, leaderResult] = await Promise.all([
      getDepartmentAssignableUsers("team_manager"),
      getDepartmentAssignableUsers("team_leader"),
    ]);

    setManagers(managerResult);
    setTeamLeaders(leaderResult);
  }, []);

  // ----------------------------------
  // LOAD DEPARTMENTS
  // ----------------------------------

  const loadDepartments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getDepartments({
        search: filters.search,
        is_active:
          filters.is_active === ""
            ? undefined
            : filters.is_active === "true",
        skip: (currentPage - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      });

      setDepartments(response.items || []);
      setTotalItems(response.total || 0);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters.search, filters.is_active, currentPage]);

  // ----------------------------------
  // INITIAL LOAD
  // ----------------------------------

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    loadAssignableUsers().catch((err) => {
      setActionError(
        `Unable to load assignment users: ${getApiErrorMessage(err)}`
      );
    });
  }, [loadAssignableUsers]);

  // ----------------------------------
  // FILTER HANDLERS
  // ----------------------------------

  const handleFilterChange = useCallback((key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setCurrentPage(1);
  }, []);

  const handleFilterReset = useCallback(() => {
    setFilters({
      search: "",
      is_active: "",
    });

    setCurrentPage(1);
  }, []);

  // ----------------------------------
  // CREATE
  // ----------------------------------

  const handleCreate = () => {
    setSelectedDepartment(null);
    setActionError("");
    setFormOpen(true);
  };

  // ----------------------------------
  // EDIT
  // ----------------------------------

  const handleEdit = (department) => {
    setSelectedDepartment(department);
    setActionError("");
    setFormOpen(true);
  };

  // ----------------------------------
  // SAVE DEPARTMENT
  // ----------------------------------

  const handleSave = async (payload) => {
    try {
      setSaving(true);
      setActionError("");

      if (selectedDepartment) {
        await updateDepartment(
          selectedDepartment.id,
          payload
        );
      } else {
        await createDepartment(payload);
      }

      setFormOpen(false);
      setSelectedDepartment(null);

      await loadDepartments();
    } catch (err) {
      throw new Error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ----------------------------------
  // VIEW DEPARTMENT DETAILS
  // ----------------------------------

  const handleView = async (department) => {
    try {
      setDetailsOpen(true);
      setDetailsLoading(true);
      setDepartmentDetails(null);
      setActionError("");

      const details = await getDepartmentById(
        department.id
      );

      const manager = managers.find(
        (user) =>
          (user.id || user._id) === details.manager_id
      );

      const teamLeader = teamLeaders.find(
        (user) =>
          (user.id || user._id) === details.team_leader_id
      );

      setDepartmentDetails({
        ...details,
        manager: manager || null,
        team_leader: teamLeader || null,
      });
    } catch (err) {
      setDetailsOpen(false);
      setActionError(
        getApiErrorMessage(err)
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // ----------------------------------
  // ACTIVATE / DEACTIVATE
  // ----------------------------------

  const handleToggleStatus = async (department) => {
    const nextStatus = !department.is_active;

    const action = nextStatus
      ? "activate"
      : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} "${department.name}"?`
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setActionError("");

      await updateDepartmentStatus(
        department.id,
        nextStatus
      );

      await loadDepartments();
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  // ----------------------------------
  // TABLE COLUMNS
  // ----------------------------------

  const columns = useMemo(
    () =>
      getDepartmentColumns({
        onView: handleView,
        onEdit: handleEdit,
        onToggleStatus: handleToggleStatus,
      }),
    [managers, teamLeaders]
  );

  // ----------------------------------
  // DISPLAY MANAGER / LEADER NAMES
  // ----------------------------------

  const tableData = useMemo(() => {
    return departments.map((department) => ({
      ...department,

      manager: managers.find(
        (user) =>
          (user.id || user._id) === department.manager_id
      ),

      team_leader: teamLeaders.find(
        (user) =>
          (user.id || user._id) === department.team_leader_id
      ),
    }));
  }, [departments, managers, teamLeaders]);

  // ----------------------------------
  // KPI VALUES
  // ----------------------------------

  const activeOnPage = departments.filter(
    (department) => department.is_active
  ).length;

  const inactiveOnPage = departments.filter(
    (department) => !department.is_active
  ).length;

  const totalPages = Math.ceil(
    totalItems / PAGE_SIZE
  );

  // ----------------------------------
  // RENDER
  // ----------------------------------

  return (
    <div className="space-y-6 pb-8">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
            <Building2 size={23} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-[var(--tf-text)]">
                Departments
              </h1>
            </div>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              Manage departments, managers and team leaders.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              loadDepartments();
              loadAssignableUsers().catch(() => {});
            }}
            disabled={loading || actionLoading}
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </Button>

          <Button onClick={handleCreate}>
            <Plus size={17} />
            Add Department
          </Button>
        </div>
      </div>

      {/* ACTION ERROR */}

      {actionError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--tf-danger)]/30 bg-[var(--tf-danger)]/5 p-4">
          <p className="text-sm text-[var(--tf-danger)]">
            {actionError}
          </p>

          <button
            type="button"
            onClick={() => setActionError("")}
            className="text-xs font-semibold text-[var(--tf-danger)]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        <KpiCard
          title="Total Departments"
          value={totalItems}
          description="Departments matching current filters"
          icon={Building2}
          iconColor="primary"
        />

        <KpiCard
          title="Active on This Page"
          value={activeOnPage}
          description="Active departments in current results"
          icon={CheckCircle2}
          iconColor="success"
        />

        <KpiCard
          title="Inactive on This Page"
          value={inactiveOnPage}
          description="Inactive departments in current results"
          icon={XCircle}
          iconColor="warning"
        />

      </div>

      {/* FILTERS */}

      <DepartmentFilters
        values={filters}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      {/* TABLE */}

      <DataTable
        columns={columns}
        data={tableData}
        loading={loading}
        error={error}
        onRetry={loadDepartments}
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={PAGE_SIZE}
        totalItems={totalItems}
        onPageChange={setCurrentPage}
        getRowId={(row) => row.id}
        minWidth="1000px"
        emptyTitle="No departments found"
        emptyDescription="Create a department or change your search and filters."
        skeletonRows={5}
      />

      {/* CREATE / EDIT FORM */}

      {formOpen && (
        <DepartmentForm
          department={selectedDepartment}
          managers={managers}
          teamLeaders={teamLeaders}
          saving={saving}
          onSubmit={handleSave}
          onCancel={() => {
            if (!saving) {
              setFormOpen(false);
              setSelectedDepartment(null);
            }
          }}
        />
      )}

      {/* DEPARTMENT DETAILS */}

      {detailsOpen && (
        detailsLoading ? (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-[var(--tf-surface)] p-8">
              <LoadingState message="Loading department details..." />
            </div>
          </div>
        ) : (
          <DepartmentDetails
            department={departmentDetails}
            onClose={() => {
              setDetailsOpen(false);
              setDepartmentDetails(null);
            }}
          />
        )
      )}

    </div>
  );
}
