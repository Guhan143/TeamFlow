
import FilterBar from "../../../components/ui/FilterBar";

const filters = [
  {
    key: "reviewStatus",
    label: "Review Stage",
    placeholder: "All Review Stages",
    options: [
      { label: "Team Leader Review", value: "tl_review" },
      { label: "Manager Review", value: "manager_review" },
      { label: "Changes Requested", value: "changes_requested" },
      { label: "Completed", value: "completed" },
    ],
  },
  {
    key: "myReviewStatus",
    label: "My Review",
    placeholder: "All My Reviews",
    options: [
      { label: "Waiting", value: "waiting" },
      { label: "On Hold", value: "on_hold" },
      { label: "Approved", value: "approved" },
      { label: "Changes Requested", value: "changes_requested" },
    ],
  },
];

export default function TeamLeaderCompletionFilters({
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
      searchPlaceholder="Search project completion reviews..."
    />
  );
}
