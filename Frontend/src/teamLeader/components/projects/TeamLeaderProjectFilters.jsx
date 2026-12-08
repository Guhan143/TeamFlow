import FilterBar from "../../../components/ui/FilterBar";

const filters = [
  {
    key: "status",
    label: "Status",
    placeholder: "All Statuses",
    options: [
      { label: "Planning", value: "planning" },
      { label: "In Progress", value: "in_progress" },
      { label: "On Hold", value: "on_hold" },
      { label: "Completed", value: "completed" },
      { label: "Cancelled", value: "cancelled" },
    ],
  },
  {
    key: "priority",
    label: "Priority",
    placeholder: "All Priorities",
    options: [
      { label: "Low", value: "low" },
      { label: "Medium", value: "medium" },
      { label: "High", value: "high" },
      { label: "Critical", value: "critical" },
    ],
  },
];

export default function TeamLeaderProjectFilters({
  values,
  onChange,
  onReset,
}) {
  return (
    <FilterBar
      filters={filters}
      values={values}
      onChange={onChange}
      onReset={onReset}
      searchPlaceholder="Search your projects..."
    />
  );
}