
export default function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="rounded-xl bg-[var(--tf-primary)]/10 p-3 text-[var(--tf-primary)]">
            <Icon size={23} />
          </div>
        )}

        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {title}
          </h1>

          {description && (
            <p className="mt-1 text-sm text-[var(--tf-muted)]">
              {description}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
