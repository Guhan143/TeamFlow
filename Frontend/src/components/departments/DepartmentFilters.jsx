
import FilterBar from "../ui/FilterBar";

export default function DepartmentFilters({
  values,
  onChange,
  onReset,
}) {
  const filters = [
    {
      key: "is_active",
      label: "Status",
      type: "select",
      placeholder: "All Statuses",
      options: [
        { label: "Active", value: "true" },
        { label: "Inactive", value: "false" },
      ],
    },
  ];

  return (
    <FilterBar
      filters={filters}
      values={values}
      onChange={onChange}
      onReset={onReset}
      searchPlaceholder="Search departments..."
      showSearch
      debounceMs={400}
    />
  );
}
