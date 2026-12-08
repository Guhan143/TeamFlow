
import FilterBar from "../../../components/ui/FilterBar";

export default function ManagerMemberFilters({
  teams = [],
  designations = [],
  values,
  onChange,
  onReset,
}) {
  const filters = [
    {
      key: "team_id",
      label: "Team",
      type: "select",
      placeholder: "All Teams",
      options: teams.map((team) => ({
        label: team.name,
        value: team.id,
      })),
    },
    {
      key: "designation_id",
      label: "Designation",
      type: "select",
      placeholder: "All Designations",
      options: designations.map((designation) => ({
        label: designation.name,
        value: designation.id,
      })),
    },
    {
      key: "is_active",
      label: "Account Status",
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
      showSearch
      searchPlaceholder="Search members by name, email or phone..."
    />
  );
}
