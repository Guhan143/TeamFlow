
import { useEffect, useMemo, useState } from "react";
import {
  X,
  FolderKanban,
  Users,
  LoaderCircle,
  AlertCircle,
  CalendarDays,
  Flag,
  FileText,
  Plus,
} from "lucide-react";

import projectService from "../../services/projectService";
import { getTeams } from "../../services/teamService";

const emptyForm = {
  project_id: "",
  team_id: "",
  title: "",
  description: "",
  priority: "medium",
  due_date: "",
};

const CLOSED_PROJECT_STATUSES = ["completed", "cancelled"];

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3.5 py-2.5 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)] focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10 disabled:cursor-not-allowed disabled:opacity-60";

const getId = (item) => {
  if (item === null || item === undefined) return "";

  if (typeof item === "string" || typeof item === "number") {
    return String(item);
  }

  if (typeof item === "object") {
    const value =
      item.id ??
      item._id ??
      item.project_id ??
      item.team_id ??
      item.$oid;

    return value ? getId(value) : "";
  }

  return "";
};

const getItems = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.data)) return response.data;

  return [];
};

const getProjectName = (project) =>
  project?.name ||
  project?.title ||
  project?.project_name ||
  "Untitled project";

const getTeamName = (team) =>
  team?.name || team?.team_name || "Untitled team";

const getProjectStatus = (project) =>
  String(project?.status || "").trim().toLowerCase();

const isProjectAvailableForTasks = (project) =>
  !CLOSED_PROJECT_STATUSES.includes(getProjectStatus(project));

const getProjectTeamIds = (project) => {
  const assignedTeams = project?.team_ids ?? project?.teams ?? [];

  if (!Array.isArray(assignedTeams)) return [];

  return assignedTeams.map(getId).filter(Boolean);
};

const toLocalDateTime = (date) => {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  const offset = parsed.getTimezoneOffset() * 60000;

  return new Date(parsed.getTime() - offset).toISOString().slice(0, 16);
};

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)]/60 p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-[var(--tf-muted)]">
        <Icon size={15} />
        {label}
      </div>

      <p className="mt-2 break-words text-sm font-semibold text-[var(--tf-text)]">
        {value || "Not available"}
      </p>
    </div>
  );
}

function FieldLabel({ htmlFor, icon: Icon, children, required }) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex items-center gap-2 text-sm font-semibold text-[var(--tf-text)]"
    >
      {Icon && (
        <Icon size={15} className="text-[var(--tf-muted)]" />
      )}

      {children}

      {required && <span className="text-rose-500">*</span>}
    </label>
  );
}

export default function TaskFormModal({
  task,
  onClose,
  onSave,
  saving = false,
}) {
  const [form, setForm] = useState(emptyForm);

  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);

  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingTeams, setLoadingTeams] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");

  // Load projects and teams.
  useEffect(() => {
    let cancelled = false;

    const loadProjectAndTeamData = async () => {
      setLoadingProjects(true);
      setLoadingTeams(true);
      setLoadError("");

      try {
        const [projectResponse, teamResponse] = await Promise.all([
          projectService.getProjects({
            skip: 0,
            limit: 100,
          }),

          getTeams({
            is_active: true,
            skip: 0,
            limit: 100,
          }),
        ]);

        if (cancelled) return;

        setProjects(getItems(projectResponse));

        setTeams(
          getItems(teamResponse).filter(
            (team) => team.is_active !== false
          )
        );
      } catch (error) {
        if (cancelled) return;

        console.error("Failed to load task form data:", error);

        setLoadError(
          error.response?.data?.detail ||
            "Unable to load projects and teams. Please try again."
        );
      } finally {
        if (!cancelled) {
          setLoadingProjects(false);
          setLoadingTeams(false);
        }
      }
    };

    loadProjectAndTeamData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Populate the form when editing an existing task.
  useEffect(() => {
    if (task) {
      setForm({
        project_id: getId(task.project_id || task.project),
        team_id: getId(task.team_id || task.team),
        title: task.title || "",
        description: task.description || "",
        priority: task.priority || "medium",
        due_date: toLocalDateTime(task.due_date),
      });
    } else {
      setForm(emptyForm);
    }

    setFormError("");
  }, [task]);

  const update = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setFormError("");
  };

  // Only open projects can receive new tasks.
  const availableProjects = useMemo(
    () => projects.filter(isProjectAvailableForTasks),
    [projects]
  );

  const selectedProject = useMemo(
    () =>
      projects.find(
        (project) => getId(project) === form.project_id
      ),
    [projects, form.project_id]
  );

  // Get only teams already assigned to the selected project.
  const availableTeams = useMemo(() => {
    if (!selectedProject) return [];

    const assignedTeamIds = getProjectTeamIds(selectedProject);

    return teams.filter((team) =>
      assignedTeamIds.includes(getId(team))
    );
  }, [selectedProject, teams]);

  const projectName = useMemo(() => {
    const relatedProject = task?.project;

    if (relatedProject && typeof relatedProject === "object") {
      return getProjectName(relatedProject);
    }

    const projectId = getId(task?.project_id || task?.project);

    const match = projects.find(
      (project) => getId(project) === projectId
    );

    return match ? getProjectName(match) : "Project unavailable";
  }, [task, projects]);

  const teamName = useMemo(() => {
    const relatedTeam = task?.team;

    if (relatedTeam && typeof relatedTeam === "object") {
      return getTeamName(relatedTeam);
    }

    const teamId = getId(task?.team_id || task?.team);

    const match = teams.find(
      (team) => getId(team) === teamId
    );

    return match ? getTeamName(match) : "Team unavailable";
  }, [task, teams]);

  const handleProjectChange = (projectId) => {
    setForm((previous) => ({
      ...previous,
      project_id: projectId,
      team_id: "",
    }));

    setFormError("");
  };

  // Validate and submit.
  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError("");

    if (!task && !form.project_id) {
      setFormError("Please select a project.");
      return;
    }

    if (!task && !selectedProject) {
      setFormError("The selected project is unavailable. Please select another project.");
      return;
    }

    if (
      !task &&
      !isProjectAvailableForTasks(selectedProject)
    ) {
      setFormError(
        "Tasks cannot be created for completed or cancelled projects."
      );
      return;
    }

    if (!task && !form.team_id) {
      setFormError("Please select a team.");
      return;
    }

    if (
      !task &&
      !availableTeams.some(
        (team) => getId(team) === form.team_id
      )
    ) {
      setFormError(
        "The selected team is not assigned to this project. Please select a valid team."
      );
      return;
    }

    if (!form.title.trim() || form.title.trim().length < 3) {
      setFormError(
        "Task title must contain at least 3 characters."
      );
      return;
    }

    if (!form.due_date) {
      setFormError("Please select a due date.");
      return;
    }

    const dueDate = new Date(form.due_date);

    if (Number.isNaN(dueDate.getTime())) {
      setFormError("Please enter a valid due date.");
      return;
    }

    if (!task && dueDate <= new Date()) {
      setFormError("Due date must be in the future.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      priority: form.priority,
      due_date: dueDate.toISOString(),
    };

    if (!task) {
      payload.project_id = form.project_id;
      payload.team_id = form.team_id;
      payload.assigned_member_ids = [];
    }

    onSave(payload);
  };

  const isLoading = loadingProjects || loadingTeams;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !saving
        ) {
          onClose?.();
        }
      }}
    >
      <div className="my-auto flex max-h-[95vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--tf-border)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
              {task ? (
                <FileText size={21} />
              ) : (
                <Plus size={21} />
              )}
            </div>

            <div>
              <h2 className="text-lg font-bold tracking-tight text-[var(--tf-text)]">
                {task ? "Edit Task" : "Create New Task"}
              </h2>

              <p className="mt-1 text-xs text-[var(--tf-muted)]">
                {task
                  ? "Update the task details and deadline."
                  : "Create and define a new task for your project team."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="rounded-xl p-2.5 text-[var(--tf-muted)] transition hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)] disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        {/* Form content */}
        <form
          id="task-form"
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {!task && (
            <section className="space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--tf-muted)]">
                  Project assignment
                </h3>

                <p className="mt-1 text-xs text-[var(--tf-muted)]">
                  Choose an active project and one of its assigned teams.
                </p>
              </div>

              {/* Project */}
              <div>
                <FieldLabel
                  htmlFor="task-project"
                  icon={FolderKanban}
                  required
                >
                  Project
                </FieldLabel>

                <select
                  id="task-project"
                  required
                  className={fieldClass}
                  value={form.project_id}
                  disabled={isLoading || saving}
                  onChange={(event) =>
                    handleProjectChange(event.target.value)
                  }
                >
                  <option value="">
                    {loadingProjects
                      ? "Loading projects..."
                      : "Select a project"}
                  </option>

                  {availableProjects.map((project) => (
                    <option
                      key={getId(project)}
                      value={getId(project)}
                    >
                      {getProjectName(project)}
                    </option>
                  ))}
                </select>
              </div>

              {!loadingProjects &&
                !loadError &&
                availableProjects.length === 0 && (
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                    <p className="text-sm font-semibold text-amber-600">
                      No available projects
                    </p>

                    <p className="mt-1 text-xs text-amber-600/80">
                      New tasks can only be created under projects
                      that are not completed or cancelled.
                    </p>
                  </div>
                )}

              {/* Team */}
              <div>
                <FieldLabel
                  htmlFor="task-team"
                  icon={Users}
                  required
                >
                  Team
                </FieldLabel>

                <select
                  id="task-team"
                  required
                  className={fieldClass}
                  value={form.team_id}
                  disabled={
                    !form.project_id ||
                    isLoading ||
                    saving
                  }
                  onChange={(event) =>
                    update("team_id", event.target.value)
                  }
                >
                  <option value="">
                    {!form.project_id
                      ? "Select a project first"
                      : loadingTeams
                        ? "Loading teams..."
                        : "Select a team"}
                  </option>

                  {availableTeams.map((team) => (
                    <option
                      key={getId(team)}
                      value={getId(team)}
                    >
                      {getTeamName(team)}
                    </option>
                  ))}
                </select>
              </div>

              {form.project_id &&
                !loadingTeams &&
                availableTeams.length === 0 && (
                  <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-600">
                    No active teams are assigned to this project.
                    Please assign a team to the project first.
                  </p>
                )}

              {form.project_id &&
                availableTeams.length > 0 && (
                  <p className="text-xs text-[var(--tf-muted)]">
                    {availableTeams.length} assigned team
                    {availableTeams.length !== 1 ? "s" : ""} available.
                  </p>
                )}
            </section>
          )}

          {/* Existing task assignment information */}
          {task && (
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--tf-muted)]">
                Project assignment
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <InfoItem
                  icon={FolderKanban}
                  label="Project"
                  value={projectName}
                />

                <InfoItem
                  icon={Users}
                  label="Assigned Team"
                  value={teamName}
                />
              </div>
            </section>
          )}

          {/* Task information */}
          <section className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--tf-muted)]">
              Task information
            </h3>

            <div>
              <FieldLabel htmlFor="task-title" required>
                Task Title
              </FieldLabel>

              <input
                id="task-title"
                required
                minLength={3}
                maxLength={150}
                className={fieldClass}
                value={form.title}
                disabled={saving}
                onChange={(event) =>
                  update("title", event.target.value)
                }
                placeholder="Enter a clear task title"
              />
            </div>

            <div>
              <FieldLabel htmlFor="task-description">
                Description
              </FieldLabel>

              <textarea
                id="task-description"
                rows={4}
                maxLength={3000}
                className={`${fieldClass} resize-y`}
                value={form.description}
                disabled={saving}
                onChange={(event) =>
                  update("description", event.target.value)
                }
                placeholder="Describe the task, expected outcome, and important details..."
              />

              <p className="mt-1.5 text-right text-xs text-[var(--tf-muted)]">
                {form.description.length}/3000
              </p>
            </div>
          </section>

          {/* Priority and deadline */}
          <section className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--tf-muted)]">
              Priority and deadline
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel
                  htmlFor="task-priority"
                  icon={Flag}
                >
                  Priority
                </FieldLabel>

                <select
                  id="task-priority"
                  className={fieldClass}
                  value={form.priority}
                  disabled={saving}
                  onChange={(event) =>
                    update("priority", event.target.value)
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <FieldLabel
                  htmlFor="task-due-date"
                  icon={CalendarDays}
                  required
                >
                  Due Date
                </FieldLabel>

                <input
                  id="task-due-date"
                  required
                  type="datetime-local"
                  min={toLocalDateTime(new Date())}
                  className={fieldClass}
                  value={form.due_date}
                  disabled={saving}
                  onChange={(event) =>
                    update("due_date", event.target.value)
                  }
                />
              </div>
            </div>
          </section>

          {/* Loading */}
          {isLoading && (
            <div className="flex items-center gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-3 text-sm text-[var(--tf-muted)]">
              <LoaderCircle
                size={17}
                className="shrink-0 animate-spin text-[var(--tf-primary)]"
              />

              Loading project and team information...
            </div>
          )}

          {/* Loading error */}
          {loadError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 text-sm text-rose-500">
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0"
              />

              <span>{loadError}</span>
            </div>
          )}

          {/* Form error */}
          {formError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 text-sm text-rose-500">
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0"
              />

              <span>{formError}</span>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-[var(--tf-border)] bg-[var(--tf-surface)] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-[var(--tf-border)] px-5 py-2.5 text-sm font-semibold text-[var(--tf-text)] transition hover:bg-[var(--tf-surface-secondary)] disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            form="task-form"
            disabled={
              saving ||
              isLoading ||
              Boolean(loadError) ||
              (!task && availableProjects.length === 0)
            }
            className="flex items-center justify-center gap-2 rounded-xl bg-[var(--tf-primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving && (
              <LoaderCircle
                size={16}
                className="animate-spin"
              />
            )}

            {saving
              ? "Saving..."
              : task
                ? "Save Changes"
                : "Create Task"}
          </button>
        </div>
      </div>
    </div>
  );
}
