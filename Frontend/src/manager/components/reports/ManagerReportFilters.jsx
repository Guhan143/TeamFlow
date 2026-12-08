import FilterBar from "../../../components/ui/FilterBar";

const taskStatusOptions = [
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "review", label: "In Review" },
  { value: "changes_requested", label: "Changes Requested" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const projectStatusOptions = [
  { value: "planning", label: "Planning" },
  { value: "in_progress", label: "In Progress" },
  { value: "on_hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const priorityOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
  { value: "critical", label: "Critical" },
];

export default function ManagerReportFilters({
  filters = {},
  options = {},
  onChange = () => {},
  onReset = () => {},
}) {
  const projectOptions = (options.projects || [])
    .map((project) => ({
      value: project.project_id ?? project.id,
      label: project.name || "Unnamed Project",
    }))
    .filter((option) => option.value);

  const teamOptions = (options.teams || [])
    .map((team) => ({
      value: team.team_id ?? team.id,
      label: team.name || "Unnamed Team",
    }))
    .filter((option) => option.value);

  const memberOptions = (options.members || [])
    .map((member) => ({
      value: member.member_id ?? member.id,
      label: member.name || "Unnamed Member",
    }))
    .filter((option) => option.value);

  const filterConfig = [
    {
      key: "start_date",
      label: "Start Date",
      type: "date",
    },
    {
      key: "end_date",
      label: "End Date",
      type: "date",
    },
    {
      key: "project_id",
      label: "Project",
      placeholder: "All Projects",
      options: projectOptions,
    },
    {
      key: "team_id",
      label: "Team",
      placeholder: "All Teams",
      options: teamOptions,
    },
    {
      key: "member_id",
      label: "Member",
      placeholder: "All Members",
      options: memberOptions,
    },
    {
      key: "status",
      label: "Task Status",
      placeholder: "All Task Statuses",
      options: taskStatusOptions,
    },
    {
      key: "project_status",
      label: "Project Status",
      placeholder: "All Project Statuses",
      options: projectStatusOptions,
    },
    {
      key: "priority",
      label: "Priority",
      placeholder: "All Priorities",
      options: priorityOptions,
    },
  ];

  return (
    <FilterBar
      filters={filterConfig}
      values={filters}
      onChange={onChange}
      onReset={onReset}
      showSearch={false}
    />
  );
}