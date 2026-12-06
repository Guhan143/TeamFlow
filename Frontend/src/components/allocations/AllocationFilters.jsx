
import { useCallback } from "react";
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
      type: "select",
      options: [
        { value: "all", label: "All Statuses" },
        { value: "active", label: "Active" },
        { value: "released", label: "Released" },
      ],
    },
  ];

  const handleFilterChange = useCallback(
    (key, value) => {
      if (key === "search") {
        setSearch(value);
      }

      if (key === "status") {
        setStatus(value);
      }
    },
    [setSearch, setStatus]
  );

  return (
    <FilterBar
      filters={filters}
      values={{
        search,
        status,
      }}
      onChange={handleFilterChange}
      onReset={onReset}
      searchPlaceholder="Search allocation, project or team..."
      showSearch
      debounceMs={400}
    />
  );
}
