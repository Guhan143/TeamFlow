
import FilterBar from "../../../components/ui/FilterBar";

const filters = [
  {
    key: "status",
    label: "Team Status",
    placeholder: "All Teams",
    options: [
      { label: "Active", value: "active" },
      { label: "Inactive", value: "inactive" },
    ],
  },
];

export default function ManagerTeamFilters({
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
      searchPlaceholder="Search teams or departments..."
    />
  );
}
