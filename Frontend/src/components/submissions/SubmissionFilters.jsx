
import FilterBar from "../ui/FilterBar";

export default function SubmissionFilters({
  values,
  onChange,
  onReset,
  projects = [],
  teams = [],
  showProject = true,
  showTeam = true,
  showStatus = true,
  searchPlaceholder = "Search task, project or submitter...",
}) {
  const filters = [];

  if (showStatus) {
    filters.push({
      key: "status",
      label: "Status",
      placeholder: "All statuses",
      options: [
        { value: "review", label: "Waiting for Review" },
        { value: "completed", label: "Approved" },
        {
          value: "changes_requested",
          label: "Changes Requested",
        },
      ],
    });
  }

  if (showProject) {
    filters.push({
      key: "project_id",
      label: "Project",
      placeholder: "All projects",
      options: projects,
    });
  }

  if (showTeam) {
    filters.push({
      key: "team_id",
      label: "Team",
      placeholder: "All teams",
      options: teams,
    });
  }

  filters.push({
    key: "dateRange",
    label: "Submission date",
    type: "dateRange",
  });

  return (
    <FilterBar
      filters={filters}
      values={values}
      onChange={onChange}
      onReset={onReset}
      searchPlaceholder={searchPlaceholder}
    />
  );
}
