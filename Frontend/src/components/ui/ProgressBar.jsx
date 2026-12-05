
export default function ProgressBar({
  value = 0,
  color = "primary",
  showLabel = false,
  height = "h-2",
}) {
  const percentage = Math.min(
    100,
    Math.max(0, Number(value) || 0)
  );

  const colors = {
    primary: "bg-[var(--tf-primary)]",
    success: "bg-[var(--tf-success)]",
    danger: "bg-[var(--tf-danger)]",
    warning: "bg-amber-500",
  };

  return (
    <div className="w-full">
      {showLabel && (
        <div className="mb-2 flex justify-end text-xs text-[var(--tf-muted)]">
          {percentage}%
        </div>
      )}

      <div
        className={`${height} w-full overflow-hidden rounded-full bg-[var(--tf-surface-secondary)]`}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            colors[color] || colors.primary
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
