
import {
  Search,
  Filter,
  RotateCcw,
} from "lucide-react";

const controlClass =
  "h-10 w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 text-sm text-[var(--tf-text)] outline-none transition focus:border-[var(--tf-primary)]";

export default function TeamLeaderTaskFilters({
  values,
  onChange,
  onReset,
  projects = [],
  teams = [],
}) {
  const handleChange = (key, value) => onChange(key, value);

  return (
    <section className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--tf-text)]">
          <Filter size={17} />
          Filter Tasks
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--tf-muted)] transition hover:text-[var(--tf-primary)]"
        >
          <RotateCcw size={14} />
          Reset
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div className="relative xl:col-span-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
          />
          <input
            value={values.search}
            onChange={(e) => handleChange("search", e.target.value)}
            placeholder="Search tasks..."
            className={`${controlClass} pl-9`}
          />
        </div>

        <select
          value={values.project_id}
          onChange={(e) => handleChange("project_id", e.target.value)}
          className={controlClass}
        >
          <option value="">All Projects</option>
          {projects.map((project) => (
            <option
              key={project.id || project._id}
              value={project.id || project._id}
            >
              {project.name || project.title || project.project_name}
            </option>
          ))}
        </select>

        <select
          value={values.team_id}
          onChange={(e) => handleChange("team_id", e.target.value)}
          className={controlClass}
        >
          <option value="">All Teams</option>
          {teams.map((team) => (
            <option key={team.id || team._id} value={team.id || team._id}>
              {team.name}
            </option>
          ))}
        </select>

        <select
          value={values.status}
          onChange={(e) => handleChange("status", e.target.value)}
          className={controlClass}
        >
          <option value="">All Statuses</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="review">In Review</option>
          <option value="changes_requested">Changes Requested</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={values.priority}
          onChange={(e) => handleChange("priority", e.target.value)}
          className={controlClass}
        >
          <option value="">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>
    </section>
  );
}
