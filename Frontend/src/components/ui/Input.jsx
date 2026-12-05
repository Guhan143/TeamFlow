import { cn } from "../../lib/utils";

export default function Input({ label, error, className, id, ...props }) {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[var(--tf-text)]"
        >
          {label}
        </label>
      )}

      <input
        id={id}
        className={cn(
          "w-full rounded-lg border bg-[var(--tf-surface)] px-3.5 py-2.5 text-sm text-[var(--tf-text)] outline-none transition placeholder:text-[var(--tf-muted)]",
          error
            ? "border-[var(--tf-danger)]"
            : "border-[var(--tf-border)] focus:border-[var(--tf-primary)]",
          className,
        )}
        {...props}
      />

      {error && <p className="text-xs text-[var(--tf-danger)]">{error}</p>}
    </div>
  );
}
