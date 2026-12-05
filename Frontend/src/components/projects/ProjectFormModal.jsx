
import { useEffect, useState } from "react";

import {
  X,
  FolderKanban,
  CalendarDays,
  Users,
  Flag,
  ChevronDown,
} from "lucide-react";

import Button from "../ui/Button";
import Input from "../ui/Input";

// =========================================
// INITIAL FORM
// =========================================

const initialForm = {
  name: "",
  description: "",
  manager_id: "",
  team_ids: [],
  required_skills: [],
  start_date: "",
  deadline: "",
  priority: "medium",
};

// =========================================
// HELPERS
// =========================================

const getId = (item) => {
  if (item === null || item === undefined) return "";

  if (typeof item === "string" || typeof item === "number") {
    return String(item);
  }

  if (typeof item === "object") {
    const value =
      item.id ??
      item._id ??
      item.team_id ??
      item.skill_id ??
      item.user_id ??
      item.$oid;

    if (value && typeof value === "object") {
      return getId(value);
    }

    return value ? String(value) : "";
  }

  return "";
};

const normalizeIds = (items = []) => {
  if (!Array.isArray(items)) return [];

  return [...new Set(items.map(getId).filter(Boolean))];
};

const getDateInputValue = (date) => {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return parsed.toISOString().slice(0, 10);
};

const getUserName = (user, fallback = "Unnamed User") =>
  user?.full_name ||
  user?.name ||
  user?.username ||
  user?.email ||
  fallback;

// =========================================
// SHARED FIELD STYLES
// =========================================

const selectClassName = `
  h-11 w-full appearance-none rounded-xl
  border border-[var(--tf-border)]
  bg-[var(--tf-bg)]
  px-4 pr-10 text-sm
  text-[var(--tf-text)]
  outline-none transition
  focus:border-[var(--tf-primary)]
  disabled:cursor-not-allowed disabled:opacity-50
`;

// =========================================
// PROJECT FORM MODAL
// =========================================

const ProjectFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  project = null,
  managers = [],
  teams = [],
  skills = [],
  loading = false,
  currentUser = null,
}) => {
  const isEdit = Boolean(project);
  const isAdmin = currentUser?.role === "admin";

  const currentUserId = getId(currentUser);

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});

  // =========================================
  // INITIALIZE FORM
  // =========================================

  useEffect(() => {
    if (!isOpen) return;

    if (project) {
      setForm({
        name: project.name || "",
        description: project.description || "",
        manager_id: getId(project.manager_id || project.manager),
        team_ids: normalizeIds(project.team_ids),
        required_skills: normalizeIds(
          project.required_skills?.length
            ? project.required_skills
            : project.required_skill_details || [],
        ),
        start_date: getDateInputValue(project.start_date),
        deadline: getDateInputValue(project.deadline),
        priority: project.priority || "medium",
      });
    } else {
      setForm({
        ...initialForm,
        manager_id: isAdmin ? "" : currentUserId,
      });
    }

    setErrors({});
  }, [isOpen, project, isAdmin, currentUserId]);

  // =========================================
  // CLOSE HANDLER
  // =========================================

  const handleClose = () => {
    if (loading) return;

    onClose?.();
  };

  if (!isOpen) return null;

  // =========================================
  // UPDATE FIELD
  // =========================================

  const updateField = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
      ...(name === "start_date" ? { deadline: "" } : {}),
    }));
  };

  // =========================================
  // MANAGER CHANGE
  // =========================================

  const handleManagerChange = (managerId) => {
    setForm((previous) => ({
      ...previous,
      manager_id: managerId,
      team_ids: [],
    }));

    setErrors((previous) => ({
      ...previous,
      manager_id: "",
      team_ids: "",
    }));
  };

  // =========================================
  // TOGGLE SELECTION
  // =========================================

  const toggleSelection = (field, id) => {
    if (!id || loading) return;

    setForm((previous) => {
      const selected = normalizeIds(previous[field]);

      return {
        ...previous,
        [field]: selected.includes(id)
          ? selected.filter((item) => item !== id)
          : [...selected, id],
      };
    });

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  // =========================================
  // VALIDATION
  // =========================================

  const validate = () => {
    const nextErrors = {};

    const trimmedName = form.name.trim();

    if (!trimmedName) {
      nextErrors.name = "Project name is required.";
    } else if (trimmedName.length < 3) {
      nextErrors.name =
        "Project name must contain at least 3 characters.";
    }

    if (isAdmin && !isEdit && !form.manager_id) {
      nextErrors.manager_id = "Please select a project manager.";
    }

    if (!isEdit && form.team_ids.length === 0) {
      nextErrors.team_ids = "Select at least one team.";
    }

    if (!form.start_date) {
      nextErrors.start_date = "Start date is required.";
    }

    if (!form.deadline) {
      nextErrors.deadline = "Deadline is required.";
    }

    if (
      form.start_date &&
      form.deadline &&
      form.deadline <= form.start_date
    ) {
      nextErrors.deadline =
        "Deadline must be after the start date.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  // =========================================
  // SUBMIT
  // =========================================

  const handleSubmit = (event) => {
    event.preventDefault();

    if (loading || !validate()) return;

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      required_skills: normalizeIds(form.required_skills),
      start_date: new Date(
        `${form.start_date}T00:00:00.000Z`,
      ).toISOString(),
      deadline: new Date(
        `${form.deadline}T23:59:59.000Z`,
      ).toISOString(),
      priority: form.priority,
    };

    if (!isEdit) {
      payload.team_ids = normalizeIds(form.team_ids);

      if (isAdmin) {
        payload.manager_id = form.manager_id;
      }
    }

    onSubmit?.(payload);
  };

  // =========================================
  // AVAILABLE TEAMS
  // =========================================

  const availableTeams = teams.filter((team) => {
    const teamManagerId = getId(
      team.manager_id || team.manager,
    );

    if (!isAdmin && currentUser?.role === "team_manager") {
      return teamManagerId === currentUserId;
    }

    if (isAdmin && form.manager_id) {
      return teamManagerId === form.manager_id;
    }

    return false;
  });

  // =========================================
  // RENDER
  // =========================================

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl"
      >
        {/* MODAL HEADER */}

        <div className="flex items-center justify-between border-b border-[var(--tf-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3">
              <FolderKanban
                size={22}
                className="text-[var(--tf-primary)]"
              />
            </div>

            <div>
              <h2
                id="project-modal-title"
                className="text-lg font-bold text-[var(--tf-text)]"
              >
                {isEdit ? "Edit Project" : "Create New Project"}
              </h2>

              <p className="text-sm text-[var(--tf-muted)]">
                {isEdit
                  ? "Update project information."
                  : "Enter the details to create a project."}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClose}
            disabled={loading}
            aria-label="Close project form"
          >
            <X size={20} />
          </Button>
        </div>

        {/* FORM */}

        <form
          id="project-form-modal"
          onSubmit={handleSubmit}
          className="flex-1 space-y-6 overflow-y-auto p-6"
        >
          {/* BASIC INFORMATION */}

          <section className="space-y-4">
            <div>
              <h3 className="font-semibold text-[var(--tf-text)]">
                Basic Information
              </h3>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Provide the project name and description.
              </p>
            </div>

            {/* PROJECT NAME */}

            <div>
              <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
                Project Name *
              </label>

              <Input
                value={form.name}
                onChange={(value) => updateField("name", value)}
                placeholder="Enter project name"
                disabled={loading}
              />

              {errors.name && (
                <p className="mt-1 text-xs text-[var(--tf-danger)]">
                  {errors.name}
                </p>
              )}
            </div>

            {/* DESCRIPTION */}

            <div>
              <label
                htmlFor="project-description"
                className="mb-2 block text-sm font-medium text-[var(--tf-text)]"
              >
                Description
              </label>

              <textarea
                id="project-description"
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Describe the project objectives and scope..."
                rows={4}
                maxLength={2000}
                disabled={loading}
                className="w-full resize-y rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg)] px-4 py-3 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)] disabled:cursor-not-allowed disabled:opacity-50"
              />

              <p className="mt-1 text-right text-xs text-[var(--tf-muted)]">
                {form.description.length}/2000
              </p>
            </div>
          </section>

          {/* PROJECT MANAGER */}

          {isAdmin && !isEdit && (
            <section className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]">
                <Users size={16} />
                Project Manager *
              </label>

              <div className="relative">
                <select
                  value={form.manager_id}
                  onChange={(event) =>
                    handleManagerChange(event.target.value)
                  }
                  disabled={loading}
                  className={selectClassName}
                >
                  <option value="">
                    Select project manager
                  </option>

                  {managers.map((manager, index) => {
                    const managerId = getId(manager);

                    if (!managerId) return null;

                    return (
                      <option key={managerId} value={managerId}>
                        {getUserName(manager, `Manager ${index + 1}`)}
                      </option>
                    );
                  })}
                </select>

                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
                />
              </div>

              {errors.manager_id && (
                <p className="text-xs text-[var(--tf-danger)]">
                  {errors.manager_id}
                </p>
              )}
            </section>
          )}

          {/* ASSIGN TEAMS */}

          {!isEdit && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]">
                  <Users size={16} />
                  Assign Teams *
                </label>

                <span className="text-xs text-[var(--tf-muted)]">
                  {form.team_ids.length} selected
                </span>
              </div>

              <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-[var(--tf-border)] p-3">
                {availableTeams.length > 0 ? (
                  availableTeams.map((team) => {
                    const id = getId(team);

                    if (!id) return null;

                    const checked = form.team_ids.includes(id);

                    return (
                      <label
                        key={id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg p-3 transition hover:bg-[var(--tf-surface-secondary)]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleSelection("team_ids", id)
                          }
                          disabled={loading}
                          className="h-4 w-4 accent-[var(--tf-primary)]"
                        />

                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--tf-text)]">
                            {team.name || "Unnamed Team"}
                          </p>

                          <p className="mt-1 text-xs text-[var(--tf-muted)]">
                            {team.description || "Team"}
                          </p>
                        </div>
                      </label>
                    );
                  })
                ) : (
                  <p className="p-3 text-sm text-[var(--tf-muted)]">
                    {isAdmin && !form.manager_id
                      ? "Select a project manager first."
                      : "No available teams found."}
                  </p>
                )}
              </div>

              {errors.team_ids && (
                <p className="text-xs text-[var(--tf-danger)]">
                  {errors.team_ids}
                </p>
              )}
            </section>
          )}

          {/* REQUIRED SKILLS */}

          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--tf-text)]">
                Required Skills
              </h3>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Select the skills required for this project.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => {
                const id = getId(skill);

                if (!id) return null;

                const selected = form.required_skills.includes(id);

                return (
                  <button
                    key={id}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      toggleSelection("required_skills", id)
                    }
                    aria-pressed={selected}
                    className={`rounded-full border px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      selected
                        ? "border-[var(--tf-primary)] bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]"
                        : "border-[var(--tf-border)] text-[var(--tf-muted)] hover:border-[var(--tf-primary)]"
                    }`}
                  >
                    {skill.name || skill.title || "Unnamed Skill"}
                  </button>
                );
              })}
            </div>

            {skills.length === 0 && (
              <p className="text-sm text-[var(--tf-muted)]">
                No skills available.
              </p>
            )}
          </section>

          {/* PROJECT TIMELINE */}

          <section className="space-y-4">
            <div>
              <h3 className="flex items-center gap-2 font-semibold text-[var(--tf-text)]">
                <CalendarDays size={18} />
                Project Timeline
              </h3>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                Set the project start date and deadline.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* START DATE */}

              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
                  Start Date *
                </label>

                <Input
                  type="date"
                  value={form.start_date}
                  onChange={(value) =>
                    updateField("start_date", value)
                  }
                  disabled={loading}
                />

                {errors.start_date && (
                  <p className="mt-1 text-xs text-[var(--tf-danger)]">
                    {errors.start_date}
                  </p>
                )}
              </div>

              {/* DEADLINE */}

              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--tf-text)]">
                  Deadline *
                </label>

                <Input
                  type="date"
                  value={form.deadline}
                  onChange={(value) =>
                    updateField("deadline", value)
                  }
                  disabled={loading}
                />

                {errors.deadline && (
                  <p className="mt-1 text-xs text-[var(--tf-danger)]">
                    {errors.deadline}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* PRIORITY */}

          <section className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-[var(--tf-text)]">
              <Flag size={16} />
              Priority
            </label>

            <div className="relative">
              <select
                value={form.priority}
                onChange={(event) =>
                  updateField("priority", event.target.value)
                }
                disabled={loading}
                className={selectClassName}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
              />
            </div>
          </section>
        </form>

        {/* MODAL FOOTER */}

        <div className="flex flex-col-reverse gap-3 border-t border-[var(--tf-border)] px-6 py-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={loading}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            form="project-form-modal"
            variant="primary"
            loading={loading}
            disabled={loading}
          >
            {isEdit ? "Save Changes" : "Create Project"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProjectFormModal;
