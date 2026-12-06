
export default function ProgressBar({
  value = 0,
  color = "primary",
  showLabel = false,
  height = "h-2",
}) {
  const percentage = Math.min(
    100,
    Math.max(0, Number(value) || 0),
  );

  const colors = {
    primary: "bg-[var(--tf-primary)]",
    success: "bg-[var(--tf-success)]",
    danger: "bg-[var(--tf-danger)]",
    warning: "bg-[var(--tf-warning)]",
  };

  return (
    <div className="w-full">
      {showLabel && (
        <div className="mb-2 flex justify-end text-xs font-semibold text-[var(--tf-muted)]">
          {percentage}%
        </div>
      )}

      <div
        className={`${height} w-full overflow-hidden rounded-full bg-[var(--tf-surface-secondary)]`}
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-700 ease-out ${
            colors[color] || colors.primary
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
