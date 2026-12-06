
import FilterBar from "../ui/FilterBar";

export default function AllocationFilters({
  search,
  setSearch,
  status,
  setStatus,
  onReset,
}) {
  const filters = [
    {
      key: "status",
      label: "Status",
      options: [
        { value: "all", label: "All Statuses" },
        { value: "active", label: "Active" },
        { value: "released", label: "Released" },
      ],
    },
  ];

  return (
    <FilterBar
      filters={filters}
      values={{
        search,
        status,
      }}
      onChange={(key, value) => {
        if (key === "search") setSearch(value);
        if (key === "status") setStatus(value);
      }}
      onReset={onReset}
      searchPlaceholder="Search allocation, project or team..."
      showSearch
      debounceMs={400}
    />
  );
}
