
import FilterBar from "../../../components/ui/FilterBar";

const filters = [
  {
    key: "notification_type",
    label: "Notification Type",
    type: "select",
    placeholder: "All types",
    options: [
      { label: "Announcement", value: "announcement" },
      { label: "Project", value: "project" },
      { label: "Task", value: "task" },
      { label: "Reminder", value: "reminder" },
      { label: "General", value: "general" },
    ],
  },
];

export default function ManagerNotificationFilters({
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
      searchPlaceholder="Search notifications..."
      showSearch
    />
  );
}
