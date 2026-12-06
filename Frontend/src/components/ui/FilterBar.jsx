
import { useEffect, useState } from "react";
import { Search, RotateCcw } from "lucide-react";

import Input from "./Input";
import Button from "./Button";

const controlClass =
  "w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-surface)] px-3 py-2.5 text-sm text-[var(--tf-text)] outline-none transition-colors focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10";

function FilterField({ filter, value, onChange }) {
  const {
    key,
    label,
    type = "select",
    placeholder,
    options = [],
  } = filter;

  if (type === "date") {
    return (
      <input
        type="date"
        aria-label={label}
        value={value || ""}
        onChange={(event) => onChange(key, event.target.value)}
        className={controlClass}
      />
    );
  }

  if (type === "dateRange") {
    const range = value || { from: "", to: "" };

    return (
      <div className="grid grid-cols-2 gap-2">
        <input
          type="date"
          aria-label={`${label} from`}
          value={range.from || ""}
          onChange={(event) =>
            onChange(key, {
              ...range,
              from: event.target.value,
            })
          }
          className={controlClass}
        />

        <input
          type="date"
          aria-label={`${label} to`}
          value={range.to || ""}
          onChange={(event) =>
            onChange(key, {
              ...range,
              to: event.target.value,
            })
          }
          className={controlClass}
        />
      </div>
    );
  }

  return (
    <select
      aria-label={label}
      value={value ?? ""}
      onChange={(event) => onChange(key, event.target.value)}
      className={controlClass}
    >
      <option value="">
        {placeholder || `All ${label}`}
      </option>

      {options.map((option) => (
        <option
          key={option.value}
          value={option.value}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
}

export default function FilterBar({
  filters = [],
  values = {},
  onChange,
  onReset,
  searchPlaceholder = "Search...",
  showSearch = true,
  debounceMs = 400,
  actions = null,
}) {
  const [searchInput, setSearchInput] = useState(
    values.search ?? "",
  );

  useEffect(() => {
    setSearchInput(values.search ?? "");
  }, [values.search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== (values.search ?? "")) {
        onChange?.("search", searchInput);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [searchInput, debounceMs, onChange, values.search]);

  const handleChange = (key, value) => {
    onChange?.(key, value);
  };

  const handleReset = () => {
    setSearchInput("");
    onReset?.();
  };

  return (
    <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {showSearch && (
          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]"
            />

            <Input
              value={searchInput}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
              placeholder={searchPlaceholder}
              className="pl-9"
              aria-label="Search"
            />
          </div>
        )}

        {filters.map((filter) => (
          <FilterField
            key={filter.key}
            filter={filter}
            value={values[filter.key]}
            onChange={handleChange}
          />
        ))}

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            className="w-full justify-center"
          >
            <RotateCcw size={16} className="mr-2" />
            Reset filters
          </Button>

          {actions}
        </div>
      </div>
    </div>
  );
}
