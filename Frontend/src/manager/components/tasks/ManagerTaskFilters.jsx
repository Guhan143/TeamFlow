
import FilterBar from "../../../components/ui/FilterBar";

const STATUS_OPTIONS = [
  { label: "To Do", value: "todo" },
  { label: "In Progress", value: "in_progress" },
  { label: "In Review", value: "review" },
  { label: "Changes Requested", value: "changes_requested" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
];

export default function ManagerTaskFilters({
  filters,
  projects,
  teams,
  onChange,
  onReset,
}) {
  const filterConfig = [
    {
      key: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: STATUS_OPTIONS,
    },
    {
      key: "project_id",
      label: "Project",
      type: "select",
      placeholder: "All projects",
      options: projects.map((project) => ({
        label: project.name || project.title || "Unnamed Project",
        value: project.id,
      })),
    },
    {
      key: "team_id",
      label: "Team",
      type: "select",
      placeholder: "All teams",
      options: teams.map((team) => ({
        label: team.name || "Unnamed Team",
        value: team.id,
      })),
    },
  ];

  return (
    <FilterBar
      filters={filterConfig}
      values={filters}
      onChange={onChange}
      onReset={onReset}
      searchPlaceholder="Search tasks..."
      showSearch
    />
  );
}
