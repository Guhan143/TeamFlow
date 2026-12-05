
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
    warning: "bg-amber-500/10 text-amber-500",
  };

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-[var(--tf-muted)]">
            {title}
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            {Number(value || 0).toLocaleString("en-IN")}
          </h2>
        </div>

        {Icon && (
          <div
            className={`shrink-0 rounded-xl p-3 ${
              iconColors[iconColor] || iconColors.primary
            }`}
          >
            <Icon size={21} />
          </div>
        )}
      </div>

      {(description || footer) && (
        <div className="mt-5 text-xs text-[var(--tf-muted)]">
          {description}
          {footer}
        </div>
      )}
    </Card>
  );
}
