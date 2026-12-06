
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

const variants = {
  primary:
    "bg-[var(--tf-primary)] text-white hover:bg-[var(--tf-primary-hover)] shadow-sm hover:shadow-md",
  secondary:
    "bg-[var(--tf-surface-secondary)] text-[var(--tf-text)] border border-[var(--tf-border)] hover:opacity-80",
  outline:
    "border border-[var(--tf-border)] text-[var(--tf-text)] hover:border-[var(--tf-primary)] hover:bg-[var(--tf-primary)]/5",
  danger:
    "bg-[var(--tf-danger)] text-white hover:opacity-90",
  ghost:
    "text-[var(--tf-muted)] hover:bg-[var(--tf-surface-secondary)] hover:text-[var(--tf-text)]",
};

const sizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2.5 text-sm",
  lg: "px-5 py-3 text-sm",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className,
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-semibold",
        "transition-all duration-200 ease-out",
        "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]",
        "focus-visible:ring-2 focus-visible:ring-[var(--tf-primary)]/40",
        "disabled:pointer-events-none disabled:opacity-50",
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className,
      )}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}
