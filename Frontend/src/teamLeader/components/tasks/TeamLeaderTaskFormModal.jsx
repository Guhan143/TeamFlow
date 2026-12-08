
import { useEffect, useMemo, useState } from "react";
import { X, ClipboardList } from "lucide-react";

const inputClass =
  "mt-1 h-11 w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 text-sm text-[var(--tf-text)] outline-none focus:border-[var(--tf-primary)]";

const initialForm = {
  title: "",
  description: "",
  project_id: "",
  team_id: "",
  assigned_member_ids: [],
  priority: "medium",
  due_date: "",
};

const getId = (item) => item?.id || item?._id;

export default function TeamLeaderTaskFormModal({
  open,
  task,
  projects = [],
  teams = [],
  onClose,
  onSave,
  saving = false,
}) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  const availableTeams = useMemo(() => {
    if (!form.project_id) return [];

    const project = projects.find(
      (item) => String(getId(item)) === String(form.project_id)
    );

    if (!project?.team_ids?.length) return teams;

    const projectTeamIds = project.team_ids.map(String);

    return teams.filter((team) =>
      projectTeamIds.includes(String(getId(team)))
    );
  }, [form.project_id, projects, teams]);

  const selectedTeam = teams.find(
    (team) => String(getId(team)) === String(form.team_id)
  );

  const members = selectedTeam?.members || [];

  useEffect(() => {
    if (!open) return;

    if (task) {
      setForm({
        ...initialForm,
        title: task.title || "",
        description: task.description || "",
        project_id: task.project_id || "",
        team_id: task.team_id || "",
        assigned_member_ids: (task.assigned_member_ids || []).map(String),
        priority: task.priority || "medium",
        due_date: task.due_date
          ? new Date(task.due_date).toISOString().slice(0, 16)
          : "",
      });
    } else {
      setForm(initialForm);
    }

    setError("");
  }, [open, task]);

  if (!open) return null;

  const change = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const toggleMember = (memberId) => {
    setForm((previous) => {
      const exists = previous.assigned_member_ids.includes(String(memberId));

      return {
        ...previous,
        assigned_member_ids: exists
          ? previous.assigned_member_ids.filter(
              (id) => id !== String(memberId)
            )
          : [...previous.assigned_member_ids, String(memberId)],
      };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (form.title.trim().length < 3) {
      setError("Task title must contain at least 3 characters.");
      return;
    }

    if (!form.project_id || !form.team_id) {
      setError("Please select both a project and a team.");
      return;
    }

    if (!form.due_date) {
      setError("Please select a task deadline.");
      return;
    }

    if (new Date(form.due_date) <= new Date()) {
      setError("The deadline must be in the future.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      priority: form.priority,
      due_date: new Date(form.due_date).toISOString(),
    };

    if (!task) {
      payload.project_id = form.project_id;
      payload.team_id = form.team_id;
      payload.assigned_member_ids = form.assigned_member_ids;
    }

    try {
      await onSave(payload, form.assigned_member_ids);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
        err?.message ||
        "Unable to save the task."
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--tf-border)] bg-[var(--tf-surface)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--tf-primary)]/10 p-2.5 text-[var(--tf-primary)]">
              <ClipboardList size={20} />
            </div>
            <div>
              <h2 className="font-semibold text-[var(--tf-text)]">
                {task ? "Edit Task" : "Create New Task"}
              </h2>
              <p className="text-xs text-[var(--tf-muted)]">
                Define task details and team assignment
              </p>
            </div>
          </div>

          <button onClick={onClose} className="rounded-lg p-2 text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)]">
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-500">
              {error}
            </div>
          )}

          <div>
            <label className="text-sm font-medium text-[var(--tf-text)]">
              Task Title *
            </label>
            <input
              required
              minLength={3}
              maxLength={150}
              value={form.title}
              onChange={(e) => change("title", e.target.value)}
              placeholder="e.g. Build responsive dashboard"
              className={inputClass}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-[var(--tf-text)]">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => change("description", e.target.value)}
              placeholder="Describe the expected work..."
              className={`${inputClass} h-auto py-3`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-[var(--tf-text)]">
                Project *
              </label>
              <select
                disabled={Boolean(task)}
                value={form.project_id}
                onChange={(e) => {
                  change("project_id", e.target.value);
                  change("team_id", "");
                  change("assigned_member_ids", []);
                }}
                className={inputClass}
              >
                <option value="">Select project</option>
                {projects.map((project) => (
                  <option key={getId(project)} value={getId(project)}>
                    {project.name || project.title || project.project_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-[var(--tf-text)]">
                Team *
              </label>
              <select
                disabled={Boolean(task) || !form.project_id}
                value={form.team_id}
                onChange={(e) => {
                  change("team_id", e.target.value);
                  change("assigned_member_ids", []);
                }}
                className={inputClass}
              >
                <option value="">Select team</option>
                {availableTeams.map((team) => (
                  <option key={getId(team)} value={getId(team)}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-[var(--tf-text)]">
              Assign Team Members
            </label>

            {!form.team_id ? (
              <p className="mt-2 rounded-xl bg-[var(--tf-surface-secondary)] p-3 text-sm text-[var(--tf-muted)]">
                Select a project and team to view available members.
              </p>
            ) : members.length ? (
              <div className="mt-2 grid max-h-48 gap-2 overflow-y-auto rounded-xl border border-[var(--tf-border)] p-3 sm:grid-cols-2">
                {members.map((member) => {
                  const memberId = String(getId(member));
                  const checked = form.assigned_member_ids.includes(memberId);

                  return (
                    <label
                      key={memberId}
                      className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-[var(--tf-surface-secondary)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(memberId)}
                        className="h-4 w-4 accent-[var(--tf-primary)]"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-[var(--tf-text)]">
                          {member.name || member.full_name}
                        </span>
                        <span className="block truncate text-xs text-[var(--tf-muted)]">
                          {member.designation || "Team Member"}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2 rounded-xl bg-[var(--tf-surface-secondary)] p-3 text-sm text-[var(--tf-muted)]">
                No members are available in this team.
              </p>
            )}

            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              {form.assigned_member_ids.length} member(s) selected
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-[var(--tf-text)]">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => change("priority", e.target.value)}
                className={inputClass}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-[var(--tf-text)]">
                Deadline *
              </label>
              <input
                type="datetime-local"
                value={form.due_date}
                onChange={(e) => change("due_date", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-[var(--tf-border)] pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--tf-border)] px-4 py-2.5 text-sm font-semibold text-[var(--tf-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[var(--tf-primary)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving..." : task ? "Save Changes" : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
