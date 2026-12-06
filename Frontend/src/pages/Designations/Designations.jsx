
import { useCallback, useEffect, useRef, useState } from "react";
import { BriefcaseBusiness, Plus, RefreshCw, X } from "lucide-react";

import Button from "../../components/ui/Button";
import SectionHeader from "../../components/ui/SectionHeader";
import FilterBar from "../../components/ui/FilterBar";

import DesignationKpiCards from "../../components/designations/DesignationKpiCards";
import DesignationTable from "../../components/designations/DesignationTable";
import DesignationFormModal from "../../components/designations/DesignationFormModal";
import DesignationDetailsModal from "../../components/designations/DesignationDetailsModal";

import {
  getDesignations,
  getDepartments,
  createDesignation,
  updateDesignation,
} from "../../services/designationService";

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
  search: "",
  department_id: "",
  status: "",
};

function getErrorMessage(error) {
  return (
    error?.response?.data?.detail ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

export default function Designations() {
  // --------------------------------
  // DATA
  // --------------------------------

  const [designations, setDesignations] = useState([]);
  const [departments, setDepartments] = useState([]);

  // --------------------------------
  // LOADING AND ERRORS
  // --------------------------------

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  // --------------------------------
  // PAGINATION
  // --------------------------------

  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // --------------------------------
  // STATISTICS
  // --------------------------------

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    departments: 0,
  });

  // --------------------------------
  // FILTERS
  // --------------------------------

  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const handleFiltersChange = useCallback((nextValues) => {
    setFilters(nextValues);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  }, []);

  const filterConfig = [
    {
      key: "department_id",
      label: "Department",
      type: "select",
      placeholder: "All Departments",
      options: departments.map((department) => ({
        label: department.name,
        value: department.id,
      })),
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      placeholder: "All Statuses",
      options: [
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
    },
  ];

  // --------------------------------
  // MODAL STATES
  // --------------------------------

  const [formOpen, setFormOpen] = useState(false);
  const [selectedDesignation, setSelectedDesignation] = useState(null);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsDesignation, setDetailsDesignation] = useState(null);

  const requestIdRef = useRef(0);

  // --------------------------------
  // LOAD DESIGNATIONS
  // --------------------------------

  const loadDesignations = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError("");

    try {
      const response = await getDesignations({
        skip: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
        search: filters.search?.trim() || undefined,
        department_id: filters.department_id || undefined,
        is_active:
          filters.status === ""
            ? undefined
            : filters.status === "active",
      });

      if (requestId !== requestIdRef.current) return;

      setDesignations(response?.items ?? []);
      setTotalItems(response?.total ?? 0);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      setError(getErrorMessage(err));
      setDesignations([]);
      setTotalItems(0);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [page, filters]);

  // --------------------------------
  // LOAD DEPARTMENTS AND KPIs
  // --------------------------------

  const loadSupportingData = useCallback(async () => {
    try {
      const [
        departmentResponse,
        allResponse,
        activeResponse,
        inactiveResponse,
      ] = await Promise.all([
        getDepartments({
          skip: 0,
          limit: 100,
          is_active: true,
        }),

        getDesignations({
          skip: 0,
          limit: 1,
        }),

        getDesignations({
          skip: 0,
          limit: 1,
          is_active: true,
        }),

        getDesignations({
          skip: 0,
          limit: 1,
          is_active: false,
        }),
      ]);

      setDepartments(departmentResponse?.items ?? []);

      setStats({
        total: allResponse?.total ?? 0,
        active: activeResponse?.total ?? 0,
        inactive: inactiveResponse?.total ?? 0,
        departments: departmentResponse?.total ?? 0,
      });
    } catch (err) {
      console.error(
        "Unable to load designation supporting data:",
        err
      );
    }
  }, []);

  // --------------------------------
  // INITIAL DATA LOADING
  // --------------------------------

  useEffect(() => {
    loadDesignations();
  }, [loadDesignations]);

  useEffect(() => {
    loadSupportingData();
  }, [loadSupportingData]);

  // --------------------------------
  // PAGINATION
  // --------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / PAGE_SIZE)
  );

  useEffect(() => {
    if (!loading && page > totalPages) {
      setPage(totalPages);
    }
  }, [loading, page, totalPages]);

  // --------------------------------
  // CREATE / UPDATE
  // --------------------------------

  const handleSave = async (payload) => {
    setSubmitting(true);
    setActionError("");

    try {
      if (selectedDesignation) {
        await updateDesignation(selectedDesignation.id, payload);
      } else {
        await createDesignation(payload);
      }

      setFormOpen(false);
      setSelectedDesignation(null);

      await Promise.all([
        loadDesignations(),
        loadSupportingData(),
      ]);
    } catch (err) {
      setActionError(getErrorMessage(err));
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------
  // TOGGLE STATUS
  // --------------------------------

  const handleToggleStatus = async (designation) => {
    const nextStatus = !designation.is_active;

    const confirmed = window.confirm(
      nextStatus
        ? `Activate "${designation.name}"?`
        : `Deactivate "${designation.name}"?`
    );

    if (!confirmed) return;

    setActionError("");

    try {
      await updateDesignation(designation.id, {
        is_active: nextStatus,
      });

      await Promise.all([
        loadDesignations(),
        loadSupportingData(),
      ]);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  // --------------------------------
  // MODAL HANDLERS
  // --------------------------------

  const openCreateModal = () => {
    setSelectedDesignation(null);
    setFormOpen(true);
  };

  const openEditModal = (designation) => {
    setSelectedDesignation(designation);
    setFormOpen(true);
  };

  const openDetailsModal = (designation) => {
    setDetailsDesignation(designation);
    setDetailsOpen(true);
  };

  const closeDetailsModal = () => {
    setDetailsOpen(false);
    setDetailsDesignation(null);
  };

  // --------------------------------
  // REFRESH
  // --------------------------------

  const handleRefresh = async () => {
    await Promise.all([
      loadDesignations(),
      loadSupportingData(),
    ]);
  };

  // --------------------------------
  // RENDER
  // --------------------------------

  return (
    <div className="space-y-6">

      <SectionHeader
        title="Designations"
        description="Manage professional roles and associate them with departments."
        icon={BriefcaseBusiness}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={`mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>

            <Button onClick={openCreateModal}>
              <Plus size={17} className="mr-2" />
              Add Designation
            </Button>
          </div>
        }
      />

      <DesignationKpiCards stats={stats} />

      {actionError && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger">
          <p>{actionError}</p>

          <button
            type="button"
            onClick={() => setActionError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <FilterBar
        filters={filterConfig}
        values={filters}
        onChange={handleFiltersChange}
        onReset={resetFilters}
        searchPlaceholder="Search designations..."
        showSearch
        debounceMs={400}
      />

      <DesignationTable
        designations={designations}
        loading={loading}
        error={error}
        onRetry={loadDesignations}
        onView={openDetailsModal}
        onEdit={openEditModal}
        onToggleStatus={handleToggleStatus}
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
      />

      <DesignationFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setSelectedDesignation(null);
        }}
        onSubmit={handleSave}
        designation={selectedDesignation}
        departments={departments}
        submitting={submitting}
      />

      <DesignationDetailsModal
        isOpen={detailsOpen}
        onClose={closeDetailsModal}
        designation={detailsDesignation}
      />

    </div>
  );
}
