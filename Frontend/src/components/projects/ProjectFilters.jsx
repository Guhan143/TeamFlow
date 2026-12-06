
import FilterBar from "../ui/FilterBar";

export default function ProjectFilters({
  filters,
  onFilterChange,
  onReset,
  teams = [],
}) {
  const filterOptions = [
    {
      key: "status",
      label: "Status",
      placeholder: "All Statuses",
      options: [
        { value: "planning", label: "Planning" },
        { value: "in_progress", label: "In Progress" },
        { value: "on_hold", label: "On Hold" },
        { value: "completed", label: "Completed" },
        { value: "cancelled", label: "Cancelled" },
      ],
    },
    {
      key: "priority",
      label: "Priority",
      placeholder: "All Priorities",
      options: [
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
        { value: "critical", label: "Critical" },
      ],
    },
    {
      key: "team_id",
      label: "Team",
      placeholder: "All Teams",
      options: teams.map((team) => ({
        value: team.id || team._id,
        label: team.name,
      })),
    },
  ];

  return (
    <FilterBar
      filters={filterOptions}
      values={filters}
      onChange={onFilterChange}
      onReset={onReset}
      searchPlaceholder="Search projects..."
      debounceMs={400}
    />
  );
}
