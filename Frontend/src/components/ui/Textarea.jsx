import { forwardRef } from "react";
import { cn } from "../../lib/utils";
const Textarea = forwardRef(
  (
    {
      label,
      error,
      helperText,
      className = "",
      id,
      rows = 4,
      required = false,
      ...props
    },
    ref,
  ) => {
    const textareaId = id || `textarea-${props.name || "field"}`;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-sm font-medium text-[var(--tf-text)]"
          >
            {label}
            {required && <span className="ml-1 text-red-500">*</span>}
          </label>
        )}

        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          required={required}
          className={cn(
            "w-full rounded-lg border bg-[var(--tf-surface)] px-3 py-2.5",
            "text-sm text-[var(--tf-text)] placeholder:text-[var(--tf-muted)]",
            "border-[var(--tf-border)] outline-none transition-colors",
            "focus:border-[var(--tf-primary)] focus:ring-2 focus:ring-[var(--tf-primary)]/15",
            "disabled:cursor-not-allowed disabled:opacity-60",
            "resize-y",
            error &&
              "border-red-500 focus:border-red-500 focus:ring-red-500/15",
            className,
          )}
          aria-invalid={Boolean(error)}
          {...props}
        />

        {error && <p className="text-xs text-red-500">{error}</p>}

        {!error && helperText && (
          <p className="text-xs text-[var(--tf-muted)]">{helperText}</p>
        )}
      </div>
    );
  },
);

Textarea.displayName = "Textarea";

export default Textarea;
