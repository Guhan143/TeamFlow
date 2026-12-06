import { useCallback, useEffect, useState } from "react";
import {
  Code2,
  Plus,
  RefreshCw,
  Search,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";

import SectionHeader from "../../components/ui/SectionHeader";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Badge from "../../components/ui/Badge";

import SkillKpiCards from "../../components/skills/SkillKpiCards";
import SkillTable from "../../components/skills/SkillTable";
import SkillFormModal from "../../components/skills/SkillFormModal";
import SkillDetailsModal from "../../components/skills/SkillDetailsModal";

import {
  getSkills,
  createSkill,
  updateSkill,
} from "../../services/skillService";

const PAGE_SIZE = 10;

const EMPTY_STATS = {
  total: 0,
  active: 0,
  inactive: 0,
};

export default function Skills() {
  const [skills, setSkills] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [total, setTotal] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingStatusId, setChangingStatusId] = useState("");

  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [detailsSkill, setDetailsSkill] = useState(null);

  // Debounce search to avoid sending a request for every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchSkills = useCallback(
    async ({ showLoader = true } = {}) => {
      if (showLoader) setLoading(true);

      setPageError("");

      const params = {
        skip: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      };

      if (search) params.search = search;
      if (category.trim()) params.category = category.trim();

      if (statusFilter === "active") params.is_active = true;
      if (statusFilter === "inactive") params.is_active = false;

      try {
        const [listResult, allResult, activeResult, inactiveResult] =
          await Promise.all([
            getSkills(params),
            getSkills({ skip: 0, limit: 1 }),
            getSkills({ is_active: true, skip: 0, limit: 1 }),
            getSkills({ is_active: false, skip: 0, limit: 1 }),
          ]);

        setSkills(listResult.items || []);
        setTotal(listResult.total || 0);

        setStats({
          total: allResult.total || 0,
          active: activeResult.total || 0,
          inactive: inactiveResult.total || 0,
        });
      } catch (error) {
        setPageError(
          error?.response?.data?.detail ||
            error?.message ||
            "Unable to load skills. Please try again.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, search, category, statusFilter],
  );

  useEffect(() => {
    fetchSkills();
  }, [fetchSkills]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchSkills({ showLoader: false });
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setStatusFilter("all");
    setPage(1);
  };

  const openCreateModal = () => {
    setSelectedSkill(null);
    setFormOpen(true);
  };

  const openEditModal = (skill) => {
    setSelectedSkill(skill);
    setFormOpen(true);
  };

  const handleSaveSkill = async (payload) => {
    setSaving(true);

    try {
      if (selectedSkill) {
        await updateSkill(selectedSkill.id, payload);
        setNotice("Skill updated successfully.");
      } else {
        await createSkill(payload);
        setNotice("Skill created successfully.");
        setPage(1);
      }

      setFormOpen(false);
      setSelectedSkill(null);

      // Fetch the latest list and summary.
      if (!selectedSkill && page !== 1) {
        // The page state change triggers the fetching effect.
        return;
      }

      await fetchSkills({ showLoader: false });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (skill) => {
    const nextStatus = !skill.is_active;

    const confirmed = window.confirm(
      nextStatus ? `Activate "${skill.name}"?` : `Deactivate "${skill.name}"?`,
    );

    if (!confirmed) return;

    setChangingStatusId(skill.id);
    setNotice("");

    try {
      await updateSkill(skill.id, {
        is_active: nextStatus,
      });

      setNotice(
        nextStatus
          ? "Skill activated successfully."
          : "Skill deactivated successfully.",
      );

      await fetchSkills({ showLoader: false });
    } catch (error) {
      setPageError(
        error?.response?.data?.detail ||
          error?.message ||
          "Unable to update skill status.",
      );
    } finally {
      setChangingStatusId("");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // If filtering reduces the result count, return to a valid page.
  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  // Clear success messages automatically when the user changes filters.
  useEffect(() => {
    setNotice("");
  }, [search, category, statusFilter]);

  return (
    <div className="tf-page space-y-6">
      <SectionHeader
        title="Skills Management"
        description="Create, organize, and manage the technical skills available across your organization."
        icon={Code2}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={handleRefresh}
              loading={refreshing}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh
            </Button>

            <Button onClick={openCreateModal}>
              <Plus size={17} />
              Add Skill
            </Button>
          </div>
        }
      />

      <SkillKpiCards stats={stats} />

      {notice && (
        <div className="tf-anim-up flex items-center gap-2 rounded-xl border border-[var(--tf-success)]/25 bg-[var(--tf-success)]/5 px-4 py-3 text-sm text-[var(--tf-success)]">
          <span className="h-2 w-2 rounded-full bg-[var(--tf-success)]" />
          {notice}
        </div>
      )}

      <SkillTable
        skills={skills}
        loading={loading}
        error={pageError}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        onRetry={() => fetchSkills()}
        onView={setDetailsSkill}
        onEdit={openEditModal}
        onToggleStatus={handleToggleStatus}
        changingStatusId={changingStatusId}
        toolbar={
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--tf-text)]">
                  <SlidersHorizontal
                    size={16}
                    className="text-[var(--tf-primary)]"
                  />
                  Skills Directory
                </h3>
                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Search and filter your organization's skills.
                </p>
              </div>

              <Badge variant="info">
                {total.toLocaleString("en-IN")} records
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className="relative xl:col-span-2">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
                />
                <Input
                  aria-label="Search skills"
                  placeholder="Search skill name..."
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  className="pl-10"
                />
              </div>

              <Input
                aria-label="Filter by category"
                placeholder="Filter by category..."
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setPage(1);
                }}
              />

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3.5 py-2.5 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10"
              >
                <option value="all">All statuses</option>
                <option value="active">Active only</option>
                <option value="inactive">Inactive only</option>
              </select>
            </div>

            {(searchInput || category || statusFilter !== "all") && (
              <div className="flex justify-end">
                <Button variant="ghost" size="sm" onClick={handleResetFilters}>
                  <RotateCcw size={14} />
                  Reset filters
                </Button>
              </div>
            )}
          </div>
        }
      />

      <SkillFormModal
        open={formOpen}
        skill={selectedSkill}
        saving={saving}
        onClose={() => {
          if (saving) return;
          setFormOpen(false);
          setSelectedSkill(null);
        }}
        onSubmit={handleSaveSkill}
      />

      {detailsSkill && (
        <SkillDetailsModal
          skill={detailsSkill}
          onClose={() => setDetailsSkill(null)}
        />
      )}
    </div>
  );
}
