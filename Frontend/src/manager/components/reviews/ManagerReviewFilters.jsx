
import FilterBar from "../../../components/ui/FilterBar";

export default function ManagerReviewFilters({
  values,
  onChange,
  onReset,
  projects = [],
  teams = [],
}) {
  const filters = [
    {
      key: "status",
      label: "Review Status",
      type: "select",
      placeholder: "All statuses",
      options: [
        { label: "Pending Review", value: "review" },
        { label: "Approved", value: "completed" },
        { label: "Changes Requested", value: "changes_requested" },
      ],
    },
    {
      key: "priority",
      label: "Priority",
      type: "select",
      placeholder: "All priorities",
      options: [
        { label: "Urgent", value: "urgent" },
        { label: "High", value: "high" },
        { label: "Medium", value: "medium" },
        { label: "Low", value: "low" },
      ],
    },
    {
      key: "project_id",
      label: "Project",
      type: "select",
      placeholder: "All projects",
      options: projects.map((project) => ({
        label: project.name,
        value: project.id,
      })),
    },
    {
      key: "team_id",
      label: "Team",
      type: "select",
      placeholder: "All teams",
      options: teams.map((team) => ({
        label: team.name,
        value: team.id,
      })),
    },
  ];

  return (
    <FilterBar
      filters={filters}
      values={values}
      onChange={onChange}
      onReset={onReset}
      searchPlaceholder="Search task, project or team..."
      showSearch
    />
  );
}
