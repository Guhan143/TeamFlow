
import FilterBar from "../../../components/ui/FilterBar";

const filters = [
  {
    key: "status",
    label: "Status",
    placeholder: "All Statuses",
    type: "select",
    options: [
      { value: "todo", label: "To Do" },
      { value: "in_progress", label: "In Progress" },
      { value: "review", label: "In Review" },
      { value: "changes_requested", label: "Changes Requested" },
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ],
  },
  {
    key: "priority",
    label: "Priority",
    placeholder: "All Priorities",
    type: "select",
    options: [
      { value: "low", label: "Low" },
      { value: "medium", label: "Medium" },
      { value: "high", label: "High" },
      { value: "urgent", label: "Urgent" },
    ],
  },
];

export default function MemberTaskFilters({
  filters: values = {},
  onChange,
  onReset,
}) {
  return (
    <FilterBar
      filters={filters}
      values={values}
      onChange={onChange}
      onReset={onReset}
      searchPlaceholder="Search tasks by title or description..."
      showSearch
    />
  );
}
