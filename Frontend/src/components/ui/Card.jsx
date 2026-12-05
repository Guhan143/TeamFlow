import { cn } from "../../lib/utils";

export default function Card({ children, className, padding = "p-5" }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] shadow-sm",
        padding,
        className,
      )}
    >
      {children}
    </div>
  );
}
