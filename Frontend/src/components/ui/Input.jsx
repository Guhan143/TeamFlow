
import { cn } from "../../lib/utils";

export default function Input({
  label,
  error,
  className,
  id,
  ...props
}) {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-semibold text-[var(--tf-text)]"
        >
          {label}
        </label>
      )}

      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error && id ? `${id}-error` : undefined}
        className={cn(
          "w-full rounded-lg border bg-[var(--tf-surface)] px-3.5 py-2.5",
          "text-sm text-[var(--tf-text)] outline-none",
          "transition-all duration-200 placeholder:text-[var(--tf-muted)]",
          "focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/10",
          error
            ? "border-[var(--tf-danger)] focus:ring-[var(--tf-danger)]/10"
            : "border-[var(--tf-border)]",
          className,
        )}
        {...props}
      />

      {error && (
        <p
          id={id ? `${id}-error` : undefined}
          className="tf-anim-up text-xs text-[var(--tf-danger)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}
