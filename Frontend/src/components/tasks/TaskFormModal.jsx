
import { useEffect, useMemo, useState } from "react";
import {
  X,
  FolderKanban,
  Users,
  LoaderCircle,
  AlertCircle,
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

const fieldClass =
  "mt-1 w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)]";

const getId = (item) =>
  String(item?.id || item?._id || item || "");

const getItems = (response) => {
  if (Array.isArray(response)) return response;
  return response?.items || response?.data?.items || [];
};

const getProjectName = (project) =>
  project?.name ||
  project?.title ||
  project?.project_name ||
  "Untitled project";

const getTeamName = (team) =>
  team?.name ||
  team?.team_name ||
  "Untitled team";

const getProjectTeamIds = (project) => {
  const assignedTeams =
    project?.team_ids ??
    project?.teams ??
    [];

  if (!Array.isArray(assignedTeams)) return [];

  return assignedTeams.map((team) => getId(team)).filter(Boolean);
};

const toLocalDateTime = (date) => {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  const offset = parsed.getTimezoneOffset() * 60000;

  return new Date(parsed.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

export default function TaskFormModal({
  task,
  onClose,
  onSave,
  saving,
}) {
  const [form, setForm] = useState(emptyForm);

  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);

  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingTeams, setLoadingTeams] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");

  // Load projects and teams when creating a task.
  useEffect(() => {
    if (task) return;

    let cancelled = false;

    const loadProjectAndTeamData = async () => {
      setLoadingProjects(true);
      setLoadingTeams(true);
      setLoadError("");

      try {
        const [projectResponse, teamResponse] =
          await Promise.all([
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
  }, [task]);

  // Initialize form for create/edit.
  useEffect(() => {
    if (task) {
      setForm({
        project_id: task.project_id || "",
        team_id: task.team_id || "",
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
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));

    setFormError("");
  };

  // Find selected project.
  const selectedProject = useMemo(
    () =>
      projects.find(
        (project) => getId(project) === form.project_id
      ),
    [projects, form.project_id]
  );

  // Only show teams assigned to the selected project.
  const availableTeams = useMemo(() => {
    if (!selectedProject) return [];

    const assignedTeamIds =
      getProjectTeamIds(selectedProject);

    return teams.filter((team) =>
      assignedTeamIds.includes(getId(team))
    );
  }, [selectedProject, teams]);

  const handleProjectChange = (projectId) => {
    setForm((prev) => ({
      ...prev,
      project_id: projectId,
      team_id: "",
    }));

    setFormError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");

    if (!task && !form.project_id) {
      setFormError("Please select a project.");
      return;
    }

    if (!task && !form.team_id) {
      setFormError("Please select a team.");
      return;
    }

    if (!form.title.trim() || form.title.trim().length < 3) {
      setFormError("Task title must contain at least 3 characters.");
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <div className="my-auto max-h-[95vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-6 shadow-xl">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[var(--tf-text)]">
              {task ? "Edit task" : "Create task"}
            </h2>

            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              {task
                ? "Update task information."
                : "Create a task for your project team."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)]"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">

          {/* Project and Team selection */}
          {!task && (
            <>
              {/* Project dropdown */}
              <label className="block text-sm font-medium text-[var(--tf-text)]">
                <span className="flex items-center gap-2">
                  <FolderKanban
                    size={16}
                    className="text-[var(--tf-muted)]"
                  />
                  Project *
                </span>

                <select
                  required
                  className={fieldClass}
                  value={form.project_id}
                  disabled={loadingProjects || saving}
                  onChange={(e) =>
                    handleProjectChange(e.target.value)
                  }
                >
                  <option value="">
                    {loadingProjects
                      ? "Loading projects..."
                      : "Select a project"}
                  </option>

                  {projects.map((project) => (
                    <option
                      key={getId(project)}
                      value={getId(project)}
                    >
                      {getProjectName(project)}
                    </option>
                  ))}
                </select>
              </label>

              {!loadingProjects &&
                !loadError &&
                projects.length === 0 && (
                  <p className="text-xs text-amber-600">
                    No projects are available.
                  </p>
                )}

              {/* Team dropdown */}
              <label className="block text-sm font-medium text-[var(--tf-text)]">
                <span className="flex items-center gap-2">
                  <Users
                    size={16}
                    className="text-[var(--tf-muted)]"
                  />
                  Team *
                </span>

                <select
                  required
                  className={fieldClass}
                  value={form.team_id}
                  disabled={
                    !form.project_id ||
                    loadingTeams ||
                    loadingProjects ||
                    saving
                  }
                  onChange={(e) =>
                    update("team_id", e.target.value)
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
              </label>

              {form.project_id &&
                !loadingTeams &&
                availableTeams.length === 0 && (
                  <p className="text-xs text-amber-600">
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
            </>
          )}

          {/* Edit mode project/team information */}
          {task && (
            <div className="grid gap-3 rounded-lg bg-[var(--tf-surface-secondary)] p-3 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[var(--tf-muted)]">
                  Project ID
                </p>
                <p className="mt-1 break-all text-sm text-[var(--tf-text)]">
                  {task.project_id}
                </p>
              </div>

              <div>
                <p className="text-xs text-[var(--tf-muted)]">
                  Team ID
                </p>
                <p className="mt-1 break-all text-sm text-[var(--tf-text)]">
                  {task.team_id}
                </p>
              </div>
            </div>
          )}

          {/* Task title */}
          <label className="block text-sm font-medium text-[var(--tf-text)]">
            Task title *

            <input
              required
              minLength={3}
              maxLength={150}
              className={fieldClass}
              value={form.title}
              disabled={saving}
              onChange={(e) =>
                update("title", e.target.value)
              }
              placeholder="Enter task title"
            />
          </label>

          {/* Description */}
          <label className="block text-sm font-medium text-[var(--tf-text)]">
            Description

            <textarea
              rows={4}
              maxLength={3000}
              className={fieldClass}
              value={form.description}
              disabled={saving}
              onChange={(e) =>
                update("description", e.target.value)
              }
              placeholder="Describe the task..."
            />
          </label>

          {/* Priority and Due date */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[var(--tf-text)]">
              Priority

              <select
                className={fieldClass}
                value={form.priority}
                disabled={saving}
                onChange={(e) =>
                  update("priority", e.target.value)
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>

            <label className="block text-sm font-medium text-[var(--tf-text)]">
              Due date *

              <input
                required
                type="datetime-local"
                min={toLocalDateTime(new Date())}
                className={fieldClass}
                value={form.due_date}
                disabled={saving}
                onChange={(e) =>
                  update("due_date", e.target.value)
                }
              />
            </label>
          </div>

          {/* Loading error */}
          {loadError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-500">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{loadError}</span>
            </div>
          )}

          {/* Form error */}
          {formError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-500">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-[var(--tf-border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-[var(--tf-border)] px-4 py-2 text-sm font-medium text-[var(--tf-text)] hover:bg-[var(--tf-surface-secondary)] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                loadingProjects ||
                loadingTeams ||
                Boolean(loadError)
              }
              className="flex items-center gap-2 rounded-lg bg-[var(--tf-primary)] px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && (
                <LoaderCircle size={16} className="animate-spin" />
              )}

              {saving
                ? "Saving..."
                : task
                  ? "Save changes"
                  : "Create task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
