
export default function SectionHeader({
  title,
  description,
  icon: Icon,
  action,
}) {
  return (
    <div className="tf-anim-up flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--tf-primary)]/10 text-[var(--tf-primary)]">
            <Icon size={19} />
          </div>
        )}

        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[var(--tf-text)]">
            {title}
          </h3>

          {description && (
            <p className="mt-1 text-xs leading-5 text-[var(--tf-muted)]">
              {description}
            </p>
          )}
        </div>
      </div>

      {action && (
        <div className="shrink-0">
          {action}
        </div>
      )}
    </div>
  );
}
