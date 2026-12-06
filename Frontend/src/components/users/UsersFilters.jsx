
import FilterBar from "../ui/FilterBar";

export default function UsersFilters({
  search,
  setSearch,
  role,
  setRole,
  status,
  setStatus,
  onReset,
}) {
  const filters = [
    {
      key: "role",
      label: "Role",
      placeholder: "All Roles",
      options: [
        { value: "admin", label: "Admin" },
        { value: "team_manager", label: "Team Manager" },
        { value: "team_leader", label: "Team Leader" },
        { value: "member", label: "Member" },
      ],
    },
    {
      key: "status",
      label: "Status",
      placeholder: "All Status",
      options: [
        { value: "true", label: "Active" },
        { value: "false", label: "Inactive" },
      ],
    },
  ];

  const values = {
    search,
    role,
    status,
  };

  const handleChange = (key, value) => {
    if (key === "search") setSearch(value);
    if (key === "role") setRole(value);
    if (key === "status") setStatus(value);
  };

  return (
    <FilterBar
      filters={filters}
      values={values}
      onChange={handleChange}
      onReset={onReset}
      searchPlaceholder="Search users by name or email..."
      debounceMs={400}
    />
  );
}
