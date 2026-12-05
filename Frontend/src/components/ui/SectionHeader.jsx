
export default function SectionHeader({
  title,
  description,
  icon: Icon,
  action,
}) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="flex items-start gap-2">
        {Icon && (
          <Icon
            size={19}
            className="mt-0.5 shrink-0 text-[var(--tf-primary)]"
          />
        )}

        <div>
          <h3 className="font-semibold">
            {title}
          </h3>

          {description && (
            <p className="mt-1 text-xs text-[var(--tf-muted)]">
              {description}
            </p>
          )}
        </div>
      </div>

      {action && <div>{action}</div>}
    </div>
  );
}
