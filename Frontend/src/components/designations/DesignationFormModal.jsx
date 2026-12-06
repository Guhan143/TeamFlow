
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  BriefcaseBusiness,
  Search,
  X,
  Check,
  Code2,
  Sparkles,
  RotateCcw,
} from "lucide-react";

import Button from "../ui/Button";
import Input from "../ui/Input";
import { getSkills } from "../../services/skillService";

const fieldClass =
  "w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10 placeholder:text-[var(--tf-muted)]";

const labelClass =
  "mb-1.5 block text-sm font-medium text-[var(--tf-text)]";

export default function DesignationFormModal({
  open,
  onClose,
  onSubmit,
  designation,
  departments = [],
  submitting = false,
}) {
  const isEdit = Boolean(designation);

  const [form, setForm] = useState({
    name: "",
    department_id: "",
    description: "",
    is_active: true,
  });

  const [skills, setSkills] = useState([]);
  const [selectedSkillIds, setSelectedSkillIds] = useState([]);
  const [skillSearch, setSkillSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const [skillsLoading, setSkillsLoading] = useState(false);
  const [skillsError, setSkillsError] = useState("");
  const [error, setError] = useState("");

  const activeDepartments = useMemo(
    () => departments.filter((item) => item.is_active),
    [departments]
  );

  const selectedSkills = useMemo(
    () =>
      selectedSkillIds
        .map((id) => skills.find((skill) => skill.id === id))
        .filter(Boolean),
    [skills, selectedSkillIds]
  );

  const categories = useMemo(
    () => [
      "All",
      ...new Set(
        skills
          .filter((skill) => skill.is_active && skill.category)
          .map((skill) => skill.category)
      ),
    ],
    [skills]
  );

  const filteredSkills = useMemo(() => {
    const query = skillSearch.trim().toLowerCase();

    return skills.filter((skill) => {
      const matchesSearch =
        !query ||
        [skill.name, skill.category, skill.description]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));

      const matchesCategory =
        activeCategory === "All" ||
        skill.category === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [skills, skillSearch, activeCategory]);

  const activeSkillCount = skills.filter(
    (skill) => skill.is_active
  ).length;

  // Initialize form
  useEffect(() => {
    if (!open) return;

    setForm({
      name: designation?.name ?? "",
      department_id: designation?.department_id ?? "",
      description: designation?.description ?? "",
      is_active: designation?.is_active ?? true,
    });

    setSelectedSkillIds(
      (designation?.skill_ids ?? []).map(String)
    );

    setSkillSearch("");
    setActiveCategory("All");
    setError("");
    setSkillsError("");
  }, [open, designation]);

  // Load skills
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    const loadSkills = async () => {
      setSkillsLoading(true);
      setSkillsError("");

      try {
        const response = await getSkills({
          skip: 0,
          limit: 100,
        });

        if (!cancelled) {
          setSkills(response?.items ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setSkillsError(
            err?.response?.data?.detail ||
              "Unable to load skills."
          );
        }
      } finally {
        if (!cancelled) {
          setSkillsLoading(false);
        }
      }
    };

    loadSkills();

    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const toggleSkill = (skill) => {
    if (!skill.is_active || submitting) return;

    setSelectedSkillIds((previous) =>
      previous.includes(skill.id)
        ? previous.filter((id) => id !== skill.id)
        : [...previous, skill.id]
    );
  };

  const removeSkill = (id) => {
    setSelectedSkillIds((previous) =>
      previous.filter((item) => item !== id)
    );
  };

  const selectAllVisible = () => {
    const visibleIds = filteredSkills
      .filter((skill) => skill.is_active)
      .map((skill) => skill.id);

    setSelectedSkillIds((previous) => [
      ...new Set([...previous, ...visibleIds]),
    ]);
  };

  const retryLoadSkills = async () => {
    setSkillsLoading(true);
    setSkillsError("");

    try {
      const response = await getSkills({
        skip: 0,
        limit: 100,
      });

      setSkills(response?.items ?? []);
    } catch (err) {
      setSkillsError(
        err?.response?.data?.detail ||
          "Unable to load skills."
      );
    } finally {
      setSkillsLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (form.name.trim().length < 2) {
      setError("Designation name must contain at least 2 characters.");
      return;
    }

    if (!form.department_id) {
      setError("Please select a department.");
      return;
    }

    if (skillsLoading || skillsError) {
      setError("Please load the skills successfully before saving.");
      return;
    }

    if (
      selectedSkillIds.some(
        (id) =>
          !skills.some(
            (skill) => skill.id === id && skill.is_active
          )
      )
    ) {
      setError("Please remove unavailable or inactive skills.");
      return;
    }

    await onSubmit({
      name: form.name.trim(),
      department_id: form.department_id,
      description: form.description.trim() || null,
      skill_ids: selectedSkillIds,
      ...(isEdit && {
        is_active: form.is_active,
      }),
    });
  };

  return createPortal(
    <div className="tf-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-5">
      <div className="tf-modal-panel tf-anim-pop my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-xl">

        {/* Header */}
        <div className="flex items-center gap-3 border-b border-[var(--tf-border)] p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
            <BriefcaseBusiness size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-[var(--tf-text)]">
              {isEdit ? "Edit Designation" : "Create Designation"}
            </h2>
            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              {isEdit
                ? "Update designation information and required skills."
                : "Create a designation and define its required skills."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-2 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]"
            aria-label="Close modal"
          >
            <X size={19} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-h-[78vh] space-y-5 overflow-y-auto p-5"
        >
          {/* Basic Information */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--tf-primary)]/10 text-xs font-semibold text-[var(--tf-primary)]">
                01
              </span>
              <h3 className="text-sm font-semibold text-[var(--tf-text)]">
                Basic Information
              </h3>
            </div>

            <Input
              label="Designation Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Frontend Developer"
              required
              maxLength={100}
            />

            <div>
              <label className={labelClass}>
                Department <span className="text-[var(--tf-danger)]">*</span>
              </label>

              <select
                name="department_id"
                value={form.department_id}
                onChange={handleChange}
                required
                className={fieldClass}
              >
                <option value="">Select department</option>
                {activeDepartments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>

              {activeDepartments.length === 0 && (
                <p className="mt-1.5 text-xs text-[var(--tf-warning)]">
                  No active departments available.
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Description</label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={3}
                maxLength={500}
                placeholder="Describe the responsibilities of this designation..."
                className={`${fieldClass} resize-y`}
              />

              <p className="mt-1 text-right text-xs text-[var(--tf-muted)]">
                {form.description.length}/500
              </p>
            </div>
          </section>

          {/* Required Skills */}
          <section className="overflow-hidden rounded-xl border border-[var(--tf-border)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--tf-border)] bg-[var(--tf-surface-secondary)]/50 p-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
                  <Sparkles size={18} />
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[var(--tf-text)]">
                    Required Skills
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
                    Select the skills expected for this role.
                  </p>
                </div>
              </div>

              <span className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--tf-text)]">
                {selectedSkillIds.length} selected
              </span>
            </div>

            <div className="space-y-4 p-4">
              {/* Selected skills */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[var(--tf-text)]">
                    Selected skills
                  </label>

                  {selectedSkillIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSkillIds([])}
                      disabled={submitting}
                      className="text-xs font-medium text-[var(--tf-danger)] hover:underline"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {selectedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedSkills.map((skill) => (
                      <span
                        key={skill.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--tf-primary)]/20 bg-[var(--tf-primary)]/5 px-2.5 py-1.5 text-xs font-medium text-[var(--tf-primary)]"
                      >
                        {skill.name}
                        <button
                          type="button"
                          onClick={() => removeSkill(skill.id)}
                          disabled={submitting}
                          className="rounded-full hover:text-[var(--tf-danger)]"
                          aria-label={`Remove ${skill.name}`}
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-[var(--tf-border)] px-3 py-4 text-center">
                    <p className="text-xs text-[var(--tf-muted)]">
                      No skills selected. Select skills from the list below.
                    </p>
                  </div>
                )}
              </div>

              {/* Search */}
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
                />

                <input
                  type="text"
                  value={skillSearch}
                  onChange={(event) => setSkillSearch(event.target.value)}
                  placeholder="Search skills..."
                  className={`${fieldClass} pl-9 pr-9`}
                />

                {skillSearch && (
                  <button
                    type="button"
                    onClick={() => setSkillSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Category filters */}
              {categories.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {categories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setActiveCategory(category)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        activeCategory === category
                          ? "border-[var(--tf-primary)] bg-[var(--tf-primary)] text-white"
                          : "border-[var(--tf-border)] bg-[var(--tf-surface)] text-[var(--tf-muted)] hover:border-[var(--tf-primary)] hover:text-[var(--tf-text)]"
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              )}

              {/* Skill list header */}
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[var(--tf-muted)]">
                  {filteredSkills.length} skills available
                </p>

                <button
                  type="button"
                  onClick={selectAllVisible}
                  disabled={
                    submitting ||
                    !filteredSkills.some((skill) => skill.is_active)
                  }
                  className="text-xs font-medium text-[var(--tf-primary)] hover:underline disabled:opacity-40"
                >
                  Select visible
                </button>
              </div>

              {/* Skill list */}
              {skillsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="tf-skeleton h-16 rounded-lg"
                    />
                  ))}
                </div>
              ) : skillsError ? (
                <div className="rounded-xl border border-[var(--tf-danger)]/20 bg-[var(--tf-danger)]/5 p-4 text-center">
                  <p className="text-sm text-[var(--tf-danger)]">
                    {skillsError}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={retryLoadSkills}
                  >
                    Try again
                  </Button>
                </div>
              ) : filteredSkills.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--tf-border)] p-6 text-center">
                  <Code2
                    size={22}
                    className="mx-auto mb-2 text-[var(--tf-muted)]"
                  />
                  <p className="text-sm font-medium text-[var(--tf-text)]">
                    {skills.length === 0
                      ? "No skills available"
                      : "No matching skills"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--tf-muted)]">
                    {skills.length === 0
                      ? "Add skills from the Skills module first."
                      : "Try a different search or category."}
                  </p>
                </div>
              ) : (
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {filteredSkills.map((skill) => {
                    const selected = selectedSkillIds.includes(skill.id);
                    const disabled = !skill.is_active || submitting;

                    return (
                      <button
                        key={skill.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleSkill(skill)}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                          selected
                            ? "border-[var(--tf-primary)] bg-[var(--tf-primary)]/5"
                            : "border-[var(--tf-border)] bg-[var(--tf-surface)] hover:border-[var(--tf-primary)]/50"
                        } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]">
                          <Code2 size={17} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[var(--tf-text)]">
                            {skill.name}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--tf-muted)]">
                            {skill.category || "General"}
                            {!skill.is_active && " · Inactive"}
                          </p>
                        </div>

                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            selected
                              ? "border-[var(--tf-primary)] bg-[var(--tf-primary)] text-white"
                              : "border-[var(--tf-border)] text-transparent"
                          }`}
                        >
                          <Check size={13} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-start gap-2 rounded-lg bg-[var(--tf-surface-secondary)] p-3">
                <Sparkles
                  size={15}
                  className="mt-0.5 shrink-0 text-[var(--tf-muted)]"
                />
                <p className="text-xs leading-5 text-[var(--tf-muted)]">
                  Required skills define the capabilities expected for this
                  designation. Member-specific skills are managed separately.
                </p>
              </div>
            </div>
          </section>

          {/* Status */}
          {isEdit && (
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--tf-border)] p-3">
              <div>
                <p className="text-sm font-medium text-[var(--tf-text)]">
                  Designation status
                </p>
                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Inactive designations cannot be assigned to new users.
                </p>
              </div>

              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    is_active: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[var(--tf-primary)]"
              />
            </label>
          )}

          {/* Error */}
          {error && (
            <div className="rounded-xl border border-[var(--tf-danger)]/20 bg-[var(--tf-danger)]/5 px-4 py-3 text-sm text-[var(--tf-danger)]">
              {error}
            </div>
          )}

          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-[var(--tf-border)] pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={submitting}
              disabled={
                submitting ||
                skillsLoading ||
                Boolean(skillsError) ||
                activeDepartments.length === 0 ||
                selectedSkillIds.some(
                  (id) =>
                    !skills.some(
                      (skill) => skill.id === id && skill.is_active
                    )
                )
              }
            >
              {isEdit ? "Save Changes" : "Create Designation"}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
