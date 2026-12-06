
import { cn } from "../../lib/utils";

const variants = {
  success: "bg-green-500/10 text-[var(--tf-success)]",
  danger: "bg-red-500/10 text-[var(--tf-danger)]",
  warning: "bg-amber-500/10 text-[var(--tf-warning)]",
  info: "bg-blue-500/10 text-[var(--tf-info)]",
  neutral: "bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]",
};

export default function Badge({
  children,
  variant = "neutral",
  className,
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
        "transition-all duration-200 hover:scale-[1.03]",
        variants[variant] || variants.neutral,
        className,
      )}
    >
      {children}
    </span>
  );
}
