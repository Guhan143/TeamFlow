import { cn } from "../../lib/utils";

const variants = {
  success: "bg-green-500/10 text-[var(--tf-success)]",
  danger: "bg-red-500/10 text-[var(--tf-danger)]",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  info: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  neutral: "bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]",
};

export default function Badge({ children, variant = "neutral", className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
