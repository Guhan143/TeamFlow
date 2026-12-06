
import Card from "./Card";

export default function KpiCard({
  title,
  value = 0,
  description,
  icon: Icon,
  iconColor = "primary",
  footer,
}) {
  const iconColors = {
    primary: "bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]",
    success: "bg-[var(--tf-success)]/10 text-[var(--tf-success)]",
    danger: "bg-[var(--tf-danger)]/10 text-[var(--tf-danger)]",
    warning: "bg-[var(--tf-warning)]/10 text-[var(--tf-warning)]",
  };

  const formattedValue =
    typeof value === "number"
      ? value.toLocaleString("en-IN")
      : value;

  return (
    <Card className="group tf-card-hover">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--tf-muted)]">
            {title}
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--tf-text)] transition-transform duration-300 group-hover:translate-x-0.5">
            {formattedValue}
          </h2>
        </div>

        {Icon && (
          <div
            className={`rounded-xl p-3 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${
              iconColors[iconColor] || iconColors.primary
            }`}
          >
            <Icon size={21} />
          </div>
        )}
      </div>

      {(description || footer) && (
        <div className="mt-5 space-y-2 text-xs text-[var(--tf-muted)]">
          {description && <p>{description}</p>}
          {footer}
        </div>
      )}
    </Card>
  );
}
