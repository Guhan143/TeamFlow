
import { CalendarDays, Filter } from "lucide-react";
import FilterBar from "../ui/FilterBar";

export default function AnalyticsFilters({
  period,
  days,
  onPeriodChange,
  onDaysChange,
}) {
  const filters = [
    {
      key: "period",
      label: "Period",
      icon: Filter,
      type: "select",
      options: [
        { value: "daily", label: "Daily" },
        { value: "weekly", label: "Weekly" },
        { value: "monthly", label: "Monthly" },
      ],
    },
    {
      key: "days",
      label: "Date Range",
      icon: CalendarDays,
      type: "select",
      options: [
        { value: "7", label: "Last 7 days" },
        { value: "30", label: "Last 30 days" },
        { value: "90", label: "Last 90 days" },
        { value: "180", label: "Last 180 days" },
        { value: "365", label: "Last 365 days" },
      ],
    },
  ];

  const handleChange = (key, value) => {
    if (key === "period") onPeriodChange(value);
    if (key === "days") onDaysChange(Number(value));
  };

  return (
    <FilterBar
      filters={filters}
      values={{
        period,
        days: String(days),
      }}
      onChange={handleChange}
      onReset={() => {
        onPeriodChange("daily");
        onDaysChange(7);
      }}
      showSearch={false}
    />
  );
}
