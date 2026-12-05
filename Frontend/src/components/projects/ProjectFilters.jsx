
import {
  Search,
  Filter,
  Flag,
  Users,
  RotateCcw,
  ChevronDown,
} from "lucide-react";

import Input from "../ui/Input";
import Button from "../ui/Button";

const selectClassName = `
  h-10 w-full appearance-none rounded-lg
  border border-[var(--tf-border)]
  bg-[var(--tf-bg)]
  pl-9 pr-9 text-sm
  text-[var(--tf-text)]
  outline-none transition
  focus:border-[var(--tf-primary)]
  disabled:cursor-not-allowed disabled:opacity-50
`;

const ProjectFilters = ({
  filters,
  onFilterChange,
  onReset,
  teams = [],
}) => {
  const handleChange = (name, value) => {
    onFilterChange(name, value);
  };

  const hasActiveFilters = Boolean(
    filters.search ||
    filters.status ||
    filters.priority ||
    filters.team_id,
  );

  return (
    <div className="space-y-4">
      {/* FILTER HEADER */}

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Filter
            size={18}
            className="text-[var(--tf-muted)]"
          />

          <h3 className="font-semibold text-[var(--tf-text)]">
            Filters
          </h3>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReset}
          disabled={!hasActiveFilters}
        >
          <RotateCcw size={14} />
          Reset
        </Button>
      </div>

      {/* FILTER FIELDS */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* SEARCH */}

        <Input
          type="text"
          value={filters.search || ""}
          onChange={(value) => handleChange("search", value)}
          placeholder="Search projects..."
          icon={Search}
        />

        {/* STATUS */}

        <div className="relative">
          <Filter
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-[var(--tf-muted)]"
          />

          <select
            value={filters.status || ""}
            onChange={(event) =>
              handleChange("status", event.target.value)
            }
            className={selectClassName}
            aria-label="Filter by project status"
          >
            <option value="">All Statuses</option>
            <option value="planning">Planning</option>
            <option value="in_progress">In Progress</option>
            <option value="on_hold">On Hold</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <ChevronDown
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
          />
        </div>

        {/* PRIORITY */}

        <div className="relative">
          <Flag
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-[var(--tf-muted)]"
          />

          <select
            value={filters.priority || ""}
            onChange={(event) =>
              handleChange("priority", event.target.value)
            }
            className={selectClassName}
            aria-label="Filter by project priority"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          <ChevronDown
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
          />
        </div>

        {/* TEAM */}

        <div className="relative">
          <Users
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-[var(--tf-muted)]"
          />

          <select
            value={filters.team_id || ""}
            onChange={(event) =>
              handleChange("team_id", event.target.value)
            }
            className={selectClassName}
            aria-label="Filter by team"
          >
            <option value="">All Teams</option>

            {teams.map((team) => {
              const teamId = team.id || team._id;

              return (
                <option key={teamId} value={teamId}>
                  {team.name}
                </option>
              );
            })}
          </select>

          <ChevronDown
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
          />
        </div>
      </div>
    </div>
  );
};

export default ProjectFilters;
