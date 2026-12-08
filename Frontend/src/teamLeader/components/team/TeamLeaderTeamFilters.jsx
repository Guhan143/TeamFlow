
import FilterBar from "../../../components/ui/FilterBar";

export default function TeamLeaderTeamFilters({
  values,
  onChange,
  onReset,
  designationOptions = [],
}) {
  return (
    <FilterBar
      values={values}
      onChange={onChange}
      onReset={onReset}
      showSearch
      searchPlaceholder="Search name, email, phone or skill..."
      filters={[
        {
          key: "designation",
          label: "Designation",
          placeholder: "All Designations",
          type: "select",
          options: designationOptions,
        },
      ]}
    />
  );
}
