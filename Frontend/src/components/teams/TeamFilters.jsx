
import FilterBar from "../ui/FilterBar";

export default function TeamFilters({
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
      placeholder: "All Status",
      options: [
        { value: "active", label: "Active Teams" },
        { value: "inactive", label: "Inactive Teams" },
      ],
    },
  ];

  const values = {
    search,
    status: status === "all" ? "" : status,
  };

  const handleChange = (key, value) => {
    if (key === "search") {
      setSearch(value);
    }

    if (key === "status") {
      setStatus(value || "all");
    }
  };

  return (
    <FilterBar
      filters={filters}
      values={values}
      onChange={handleChange}
      onReset={onReset}
      searchPlaceholder="Search teams by name or description..."
      debounceMs={400}
    />
  );
}
