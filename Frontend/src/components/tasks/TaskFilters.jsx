
import FilterBar from "../ui/FilterBar";

const filters = [
  {
    key: "status",
    label: "Status",
    type: "select",
    placeholder: "All statuses",
    options: [
      { value: "todo", label: "To Do" },
      { value: "in_progress", label: "In Progress" },
      { value: "review", label: "In Review" },
      {
        value: "changes_requested",
        label: "Changes Requested",
      },
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ],
  },
  {
    key: "priority",
    label: "Priority",
    type: "select",
    placeholder: "All priorities",
    options: [
      { value: "low", label: "Low" },
      { value: "medium", label: "Medium" },
      { value: "high", label: "High" },
      { value: "urgent", label: "Urgent" },
    ],
  },
];

export default function TaskFilters({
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
      debounceMs={400}
    />
  );
}
